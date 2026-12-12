package server

import (
	"bytes"
	"cmp"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/muchobien/lyra/internal/repos"
	"github.com/muchobien/lyra/internal/store"
)

const (
	promotionRebase = "rebase"
	promotionSquash = "squash"
	promotionBranch = "branch"
	promotionRefs   = "refs/promotions/"
)

var promotionPushed = []string{"pushed", "opened", "merged", "closed"}

type promoteRequest struct {
	Pull   int64  `json:"pull,omitzero" doc:"The Lyra pull request to promote: its head, onto its base."`
	Branch string `json:"branch,omitzero" doc:"A Lyra branch to promote instead of a pull request."`
	Base   string `json:"base,omitzero" doc:"The Lyra branch the work is on; defaults to the PR's base."`
	Mode   string `json:"mode,omitzero" enum:"rebase,squash,branch" doc:"Defaults to rebase; branch pushes as is."`
	Target string `json:"target,omitzero" doc:"The GitHub branch to push; defaults to lyra/<branch>."`
	Title  string `json:"title,omitzero" doc:"Defaults to the PR's title or the last subject."`
	Body   string `json:"body,omitzero" doc:"The GitHub pull request's description; defaults to the pull request's."`
	Ready  bool   `json:"ready,omitzero" doc:"Open the GitHub pull request ready for review instead of as a draft."`
	DryRun bool   `json:"dry_run,omitzero" doc:"Return what would be pushed without pushing; needs only read access."`
	Expect string `json:"expect,omitzero" doc:"The source commit that was reviewed; required unless dry_run."`

	Labels    []string `json:"labels,omitzero" doc:"Labels to add to the GitHub pull request."`
	Assignees []string `json:"assignees,omitzero" doc:"Logins to assign; @me is the token's user."`
	Reviewers []string `json:"reviewers,omitzero" doc:"Logins to request a review from."`
}

type promoteInput struct {
	RepoPath
	Body promoteRequest
}

type promotedCommit struct {
	SHA      string `json:"sha" doc:"The Lyra commit."`
	Subject  string `json:"subject"`
	Promoted string `json:"promoted" doc:"The commit pushed for it; empty when it changed nothing on GitHub's branch."`
}

type promotionResult struct {
	store.Promotion
	Commits []promotedCommit `json:"commits"`
	EventID int64            `json:"event_id"`
}

type promotionSource struct {
	upstream store.Upstream
	synced   []string
	lyraBase string
	merged   []string
	onto     string
	host     string
	as       store.Signer
}

func (s *Server) handlePromote(r *http.Request, input *promoteInput) (*body[promotionResult], error) {
	ctx := r.Context()
	request := input.Body
	scope := scopeAdmin
	if request.DryRun {
		scope = scopeRead
	}
	repo, err := s.lookupRepo(r, scope, input.fullName())
	if err != nil {
		return nil, err
	}
	if !request.DryRun && request.Expect == "" {
		return nil, badRequest("expect is required: pass the source commit from a dry run")
	}
	unlock := s.lockUpstream(repo.Name)
	defer unlock()
	host, _, err := net.SplitHostPort(r.Host)
	if err != nil {
		host = r.Host
	}
	promotion, commits, err := s.planPromotion(ctx, repo.Name, host, request)
	if err != nil || request.DryRun {
		return replyPromotion(promotionResult{Promotion: promotion, Commits: commits}, err)
	}
	if promotion.SourceSHA != request.Expect {
		return nil, conflict(promotion.Source + " is at " + promotion.SourceSHA + ", not " + request.Expect)
	}
	promotion.Status = "prepared"
	actor := identityFrom(r).actor
	if promotion, err = s.store.CreatePromotion(ctx, actor, promotion); err != nil {
		return nil, err
	}
	ref := promotionRefs + strconv.FormatInt(promotion.ID, 10)
	if err := s.git.UpdateRef(ctx, s.repoDir(repo.Name), ref, promotion.CommitSHA, ""); err != nil {
		return nil, err
	}
	promotion, eventID, err := s.publishPromotion(ctx, actor, promotion)
	return replyPromotion(promotionResult{Promotion: promotion, Commits: commits, EventID: eventID}, err)
}

func replyPromotion(result promotionResult, err error) (*body[promotionResult], error) {
	if err != nil {
		return nil, err
	}
	return reply(result)
}

func (s *Server) planPromotion(
	ctx context.Context,
	repo, host string,
	request promoteRequest,
) (store.Promotion, []promotedCommit, error) {
	upstream, err := s.store.Upstream(ctx, repo)
	if err != nil {
		return store.Promotion{}, nil, missing(err, repo+" has no upstream to promote to")
	}
	promotion := store.Promotion{
		Repo: repo, Pull: request.Pull, Source: request.Branch, Base: request.Base, Mode: request.Mode,
		Target: request.Target, Title: request.Title, Body: request.Body, Draft: !request.Ready, Status: "preview",
		Labels: request.Labels, Assignees: request.Assignees, Reviewers: request.Reviewers,
	}
	if err := s.promotionDefaults(ctx, upstream, &promotion); err != nil {
		return promotion, nil, err
	}
	source, err := s.promotionBase(ctx, upstream, &promotion)
	if err != nil {
		return promotion, nil, err
	}
	source.host = host
	source.as = upstream.Signer
	commits, err := s.promotionCommits(ctx, source, &promotion)
	if err != nil {
		return promotion, nil, err
	}
	if promotion.Title == "" {
		promotion.Title = commits[len(commits)-1].Subject
	}
	return promotion, commits, nil
}

func (s *Server) promotionDefaults(ctx context.Context, upstream store.Upstream, promotion *store.Promotion) error {
	if (promotion.Pull == 0) == (promotion.Source == "") {
		return badRequest("pass a pull request or a branch to promote")
	}
	if promotion.Pull != 0 {
		pull, err := s.store.Pull(ctx, upstream.Repo, promotion.Pull)
		if err != nil {
			return missing(err, "pull request not found")
		}
		if pull.State != stateOpen {
			return store.InvalidError(fmt.Sprintf("pull request #%d is %s", pull.Number, pull.State))
		}
		promotion.Source = pull.Head
		promotion.Base = cmp.Or(promotion.Base, pull.Base)
		promotion.Title = cmp.Or(promotion.Title, pull.Title)
		promotion.Body = cmp.Or(promotion.Body, pull.Body)
	}
	promotion.Base = cmp.Or(promotion.Base, upstream.DefaultBranch)
	promotion.Mode = cmp.Or(promotion.Mode, promotionRebase)
	promotion.Target = cmp.Or(promotion.Target, "lyra/"+promotion.Source)
	synced := trackedBranches(upstream, upstream.DefaultBranch)
	switch {
	case slices.Contains(synced, promotion.Source):
		return badRequest(promotion.Source + " is synced from GitHub; promote a branch with work on it")
	case !s.git.ValidRef(ctx, "refs/heads/"+promotion.Target):
		return badRequest(promotion.Target + " isn't a valid branch name")
	case slices.Contains(synced, promotion.Target) || promotion.Target == upstream.DefaultBranch:
		return badRequest(promotion.Target + " is synced from GitHub; pick another target")
	}
	sha, err := s.git.ResolveCommit(ctx, s.repoDir(upstream.Repo), "refs/heads/"+promotion.Source)
	if err != nil {
		return notFound("branch " + promotion.Source + " not found")
	}
	promotion.SourceSHA = sha
	return nil
}

func (s *Server) promotionBase(
	ctx context.Context,
	upstream store.Upstream,
	promotion *store.Promotion,
) (promotionSource, error) {
	dir := s.repoDir(upstream.Repo)
	source := promotionSource{upstream: upstream, synced: trackedBranches(upstream, upstream.DefaultBranch)}
	lyraBase, err := s.git.ResolveCommit(ctx, dir, "refs/heads/"+promotion.Base)
	if err != nil {
		return source, notFound("branch " + promotion.Base + " not found")
	}
	source.lyraBase = lyraBase
	promotions, err := s.store.Promotions(ctx, upstream.Repo)
	if err != nil {
		return source, err
	}
	for _, promoted := range promotions {
		if promoted.Status == "merged" {
			source.merged = append(source.merged, promoted.SourceSHA)
		}
	}
	if slices.Contains(source.synced, promotion.Base) {
		source.onto, err = s.git.ResolveCommit(ctx, dir, upstreamBranches+promotion.Base)
		if err != nil {
			return source, conflict(promotion.Base + " isn't on GitHub yet; sync the upstream first")
		}
		promotion.BaseSHA = source.onto
		return source, nil
	}
	parent, err := s.latestPromotion(ctx, upstream.Repo, func(candidate store.Promotion) bool {
		return candidate.Source == promotion.Base && slices.Contains(promotionPushed, candidate.Status)
	})
	if err != nil {
		return source, conflict(promotion.Base + " isn't synced from GitHub and hasn't been promoted; promote it first")
	}
	if parent.SourceSHA != lyraBase {
		return source, conflict(fmt.Sprintf(
			"%s has commits newer than promotion %d; promote it again first", promotion.Base, parent.ID,
		))
	}
	source.onto = parent.CommitSHA
	promotion.Base, promotion.BaseSHA = parent.Target, parent.CommitSHA
	return source, nil
}

func (s *Server) latestPromotion(
	ctx context.Context,
	repo string,
	match func(store.Promotion) bool,
) (store.Promotion, error) {
	promotions, err := s.store.Promotions(ctx, repo)
	if err != nil {
		return store.Promotion{}, err
	}
	for _, promotion := range promotions {
		if match(promotion) {
			return promotion, nil
		}
	}
	return store.Promotion{}, store.ErrNotFound
}

func (s *Server) promotionCommits(
	ctx context.Context,
	source promotionSource,
	promotion *store.Promotion,
) ([]promotedCommit, error) {
	dir := s.repoDir(promotion.Repo)
	excluded := append([]string{source.lyraBase}, source.merged...)
	log, err := s.git.Log(ctx, dir, promotion.SourceSHA, squashCommitLimit, excluded...)
	if err != nil {
		return nil, err
	}
	if len(log) == 0 {
		return nil, store.InvalidError(promotion.Base + " already contains every commit on " + promotion.Source)
	}
	slices.Reverse(log)
	commits := []promotedCommit{}
	for _, commit := range log {
		commits = append(commits, promotedCommit{SHA: commit.SHA, Subject: commit.Subject})
	}
	switch promotion.Mode {
	case promotionBranch:
		mergeBase, err := s.git.MergeBase(ctx, dir, source.lyraBase, promotion.SourceSHA)
		if err != nil {
			return nil, err
		}
		if onGitHub, err := s.git.IsAncestor(ctx, dir, mergeBase, source.onto); err != nil || !onGitHub {
			return nil, errors.Join(err, conflict(promotion.Source+
				" starts from commits GitHub doesn't have; promote it with rebase or squash"))
		}
		for index := range commits {
			commits[index].Promoted = commits[index].SHA
		}
		promotion.CommitSHA = promotion.SourceSHA
	case promotionSquash:
		err = s.squashPromotion(ctx, source, promotion, log)
		commits[len(commits)-1].Promoted = promotion.CommitSHA
	default:
		err = s.rebasePromotion(ctx, source, promotion, log, commits)
	}
	return commits, err
}

func (s *Server) squashPromotion(
	ctx context.Context,
	source promotionSource,
	promotion *store.Promotion,
	log []repos.Commit,
) error {
	dir := s.repoDir(promotion.Repo)
	if len(log[0].Parents) == 0 {
		return store.InvalidError(promotion.Source + " has no commits in common with " + promotion.Base)
	}
	tree, conflicts, err := s.git.MergeTreeFrom(ctx, dir, log[0].Parents[0], source.onto, promotion.SourceSHA)
	if err != nil {
		return err
	}
	if len(conflicts) > 0 {
		return conflict(promotion.Source + " conflicts with GitHub's " + promotion.Base + " in " +
			strings.Join(conflicts, ", "))
	}
	if ontoTree, err := s.git.TreeOf(ctx, dir, source.onto); err != nil || ontoTree == tree {
		return errors.Join(err, store.InvalidError("GitHub's "+promotion.Base+" already has every change"))
	}
	text := cmp.Or(promotion.Title, log[len(log)-1].Subject) + "\n"
	if promotion.Body != "" {
		text += "\n" + strings.TrimSpace(promotion.Body) + "\n"
	}
	promotion.CommitSHA, err = s.promotionCommit(ctx, dir, source, tree, log[0].Author,
		log[len(log)-1].Committer.Date, text)
	return err
}

func (s *Server) rebasePromotion(
	ctx context.Context,
	source promotionSource,
	promotion *store.Promotion,
	log []repos.Commit,
	commits []promotedCommit,
) error {
	dir := s.repoDir(promotion.Repo)
	onto := source.onto
	for index, commit := range log {
		if len(commit.Parents) != 1 {
			return store.InvalidError(commit.SHA[:7] + " is a merge commit; promote with squash instead")
		}
		tree, conflicts, err := s.git.MergeTreeFrom(ctx, dir, commit.Parents[0], onto, commit.SHA)
		if err != nil {
			return err
		}
		if len(conflicts) > 0 {
			return conflict(fmt.Sprintf("replaying %s (%s) onto GitHub's %s conflicts in %s",
				commit.SHA[:7], commit.Subject, promotion.Base, strings.Join(conflicts, ", ")))
		}
		ontoTree, err := s.git.TreeOf(ctx, dir, onto)
		if err != nil {
			return err
		}
		if tree == ontoTree {
			continue
		}
		text := commit.Subject + "\n"
		if commit.Body != "" {
			text += "\n" + commit.Body + "\n"
		}
		step := source
		step.onto = onto
		if onto, err = s.promotionCommit(ctx, dir, step, tree, commit.Author, commit.Committer.Date, text); err != nil {
			return err
		}
		commits[index].Promoted = onto
	}
	if onto == source.onto {
		return store.InvalidError("GitHub's " + promotion.Base + " already has every change")
	}
	promotion.CommitSHA = onto
	return nil
}

func (s *Server) promotionCommit(
	ctx context.Context,
	dir string,
	source promotionSource,
	tree string,
	author repos.Person,
	date, text string,
) (string, error) {
	authored, err := time.Parse(time.RFC3339, author.Date)
	if err != nil {
		return "", err
	}
	committed, err := time.Parse(time.RFC3339, date)
	if err != nil {
		return "", err
	}
	authorLine := gitIdentity(author.Name, author.Email, authored)
	committer := gitIdentity("Lyra", "lyra@"+source.host, committed)
	if source.as.Login != "" {
		authorLine = gitIdentity(source.as.Name, source.as.Email, authored)
		committer = gitIdentity(source.as.Name, source.as.Email, committed)
	}
	headers := "tree " + tree + "\nparent " + source.onto + "\nauthor " + authorLine + "\ncommitter " + committer + "\n"
	return s.writeSignedCommit(ctx, dir, headers, text)
}

func (s *Server) publishPromotion(
	ctx context.Context,
	actor store.Actor,
	promotion store.Promotion,
) (store.Promotion, int64, error) {
	upstream, err := s.store.Upstream(ctx, promotion.Repo)
	if err != nil {
		return promotion, 0, missing(err, promotion.Repo+" has no upstream to promote to")
	}
	token, err := s.openSecret(upstream.Token)
	if err != nil {
		return promotion, 0, err
	}
	previous, err := s.latestPromotion(ctx, promotion.Repo, func(candidate store.Promotion) bool {
		return candidate.Target == promotion.Target && slices.Contains(promotionPushed, candidate.Status)
	})
	if err != nil && !errors.Is(err, store.ErrNotFound) {
		return promotion, 0, err
	}
	dir := s.repoDir(promotion.Repo)
	config := s.upstreamGitConfig(token)
	ref := "refs/heads/" + promotion.Target
	if err := s.git.Push(ctx, dir, upstream.URL, config, promotion.CommitSHA, ref, previous.CommitSHA); err != nil {
		promotion.Status, promotion.Error = "failed", err.Error()
		if previous.ID == 0 {
			promotion.Error += "; if " + promotion.Target + " already exists on GitHub, pick another target"
		}
		return s.store.UpdatePromotion(ctx, actor, promotion, "promotion.failed")
	}
	promotion.Status, promotion.Error = "pushed", ""
	if promotion, _, err = s.store.UpdatePromotion(ctx, actor, promotion, "promotion.pushed"); err != nil {
		return promotion, 0, err
	}
	published := promotion
	published.Body, err = s.githubBody(ctx, token, upstream, promotion.Body)
	var number int64
	var link string
	if err == nil {
		number, link, err = s.openGitHubPull(ctx, token, upstream, published)
	}
	if err == nil {
		err = s.addGitHubPullDetails(ctx, token, upstream, number, promotion)
	}
	if err != nil {
		promotion.GitHubPull, promotion.GitHubURL, promotion.Error = number, link, err.Error()
		return s.store.UpdatePromotion(ctx, actor, promotion, "promotion.failed")
	}
	promotion.Status, promotion.GitHubPull, promotion.GitHubURL = "opened", number, link
	return s.store.UpdatePromotion(ctx, actor, promotion, "promotion.opened")
}

type githubPull struct {
	Number   int64  `json:"number"`
	HTMLURL  string `json:"html_url"`
	State    string `json:"state"`
	Merged   bool   `json:"merged"`
	MergeSHA string `json:"merge_commit_sha"`
	Base     struct {
		Ref string `json:"ref"`
	} `json:"base"`
}

func (s *Server) githubSlug(upstream store.Upstream) string {
	return strings.TrimSuffix(strings.TrimPrefix(upstream.URL, strings.TrimSuffix(s.config.GitHubURL, "/")+"/"), ".git")
}

func (s *Server) openGitHubPull(
	ctx context.Context,
	token []byte,
	upstream store.Upstream,
	promotion store.Promotion,
) (int64, string, error) {
	slug := s.githubSlug(upstream)
	owner, _, _ := strings.Cut(slug, "/")
	query := url.Values{"state": {"open"}, "head": {owner + ":" + promotion.Target}}
	var open []githubPull
	if err := s.github(ctx, token, http.MethodGet, "/repos/"+slug+"/pulls?"+query.Encode(), nil, &open); err != nil {
		return 0, "", err
	}
	if len(open) > 0 {
		pull := open[0]
		path := "/repos/" + slug + "/pulls/" + strconv.FormatInt(pull.Number, 10)
		payload := map[string]string{"title": promotion.Title, "body": promotion.Body, "base": promotion.Base}
		err := s.github(ctx, token, http.MethodPatch, path, payload, &pull)
		return pull.Number, pull.HTMLURL, err
	}
	payload := map[string]any{
		"title": promotion.Title, "body": promotion.Body, "head": promotion.Target,
		"base": promotion.Base, "draft": promotion.Draft,
	}
	var created githubPull
	err := s.github(ctx, token, http.MethodPost, "/repos/"+slug+"/pulls", payload, &created)
	return created.Number, created.HTMLURL, err
}

func (s *Server) addGitHubPullDetails(
	ctx context.Context,
	token []byte,
	upstream store.Upstream,
	number int64,
	promotion store.Promotion,
) error {
	slug := s.githubSlug(upstream)
	issue := "/repos/" + slug + "/issues/" + strconv.FormatInt(number, 10)
	if len(promotion.Labels) > 0 {
		payload := map[string][]string{"labels": promotion.Labels}
		if err := s.github(ctx, token, http.MethodPost, issue+"/labels", payload, nil); err != nil {
			return err
		}
	}
	if len(promotion.Assignees) > 0 {
		assignees := []string{}
		for _, login := range promotion.Assignees {
			if login == "@me" && upstream.Signer.Login == "" {
				return store.InvalidError("@me needs an upstream token that can read its GitHub user")
			}
			if login == "@me" {
				login = upstream.Signer.Login
			}
			assignees = append(assignees, login)
		}
		payload := map[string][]string{"assignees": assignees}
		if err := s.github(ctx, token, http.MethodPost, issue+"/assignees", payload, nil); err != nil {
			return err
		}
	}
	if len(promotion.Reviewers) > 0 {
		path := "/repos/" + slug + "/pulls/" + strconv.FormatInt(number, 10) + "/requested_reviewers"
		payload := map[string][]string{"reviewers": promotion.Reviewers}
		if err := s.github(ctx, token, http.MethodPost, path, payload, nil); err != nil {
			return err
		}
	}
	return nil
}

func (s *Server) github(ctx context.Context, token []byte, method, path string, payload, result any) error {
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	var reader io.Reader
	if payload != nil {
		data, err := json.Marshal(payload)
		if err != nil {
			return err
		}
		reader = bytes.NewReader(data)
	}
	endpoint := strings.TrimSuffix(s.config.GitHubAPIURL, "/") + path
	request, err := http.NewRequestWithContext(ctx, method, endpoint, reader)
	if err != nil {
		return err
	}
	request.Header.Set("Authorization", "Bearer "+string(token))
	request.Header.Set("Accept", "application/vnd.github+json")
	request.Header.Set("X-GitHub-Api-Version", "2022-11-28")
	request.Header.Set("Content-Type", "application/json")
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return fmt.Errorf("GitHub %s %s: %w", method, path, err)
	}
	defer response.Body.Close()
	data, err := io.ReadAll(io.LimitReader(response.Body, 1<<20))
	if err != nil {
		return err
	}
	if response.StatusCode >= http.StatusMultipleChoices {
		var failure struct {
			Message string `json:"message"`
			Errors  []struct {
				Message string `json:"message"`
			} `json:"errors"`
		}
		_ = json.Unmarshal(data, &failure)
		for _, detail := range failure.Errors {
			failure.Message += "; " + detail.Message
		}
		return fmt.Errorf("GitHub %s %s: %s: %s", method, path, response.Status, failure.Message)
	}
	if result == nil {
		return nil
	}
	return json.Unmarshal(data, result)
}

func (s *Server) handleListPromotions(r *http.Request, input *RepoPath) (*body[[]store.Promotion], error) {
	repo, err := s.lookupRepo(r, scopeRead, input.fullName())
	if err != nil {
		return nil, err
	}
	promotions, err := s.store.Promotions(r.Context(), repo.Name)
	if err != nil {
		return nil, err
	}
	return reply(promotions)
}

func (s *Server) handleGetPromotion(r *http.Request, input *ItemPath) (*body[store.Promotion], error) {
	repo, err := s.lookupRepo(r, scopeRead, input.fullName())
	if err != nil {
		return nil, err
	}
	promotion, err := s.store.Promotion(r.Context(), repo.Name, input.Number)
	if err != nil {
		return nil, missing(err, "promotion not found")
	}
	return reply(promotion)
}

func (s *Server) handleRetryPromotion(r *http.Request, input *ItemPath) (*body[promotionResult], error) {
	ctx := r.Context()
	repo, err := s.lookupRepo(r, scopeAdmin, input.fullName())
	if err != nil {
		return nil, err
	}
	unlock := s.lockUpstream(repo.Name)
	defer unlock()
	promotion, err := s.store.Promotion(ctx, repo.Name, input.Number)
	if err != nil {
		return nil, missing(err, "promotion not found")
	}
	if promotion.Status != "failed" && (promotion.Status != "pushed" || promotion.Error == "") {
		return nil, conflict(fmt.Sprintf("promotion %d is %s; only failed promotions can be retried",
			promotion.ID, promotion.Status))
	}
	promotion, eventID, err := s.publishPromotion(ctx, identityFrom(r).actor, promotion)
	return replyPromotion(promotionResult{Promotion: promotion, Commits: []promotedCommit{}, EventID: eventID}, err)
}
