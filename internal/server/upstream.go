package server

import (
	"context"
	"encoding/base64"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/muchobien/lyra/internal/store"
)

const upstreamBranches = "refs/upstream/heads/"

var upstreamRefspecs = []string{"+refs/heads/*:" + upstreamBranches + "*", "+refs/tags/*:refs/upstream/tags/*"}

type setUpstreamRequest struct {
	URL          string   `json:"url" doc:"The GitHub repository, such as https://github.com/acme/api."`
	Token        string   `json:"token,omitzero" doc:"GitHub token for contents and pull requests; kept when omitted."`
	Tracked      []string `json:"tracked,omitzero" doc:"Branches besides the default branch that sync updates."`
	SyncInterval int64    `json:"sync_interval,omitzero" minimum:"0" doc:"Minutes between automatic syncs; 0 is off."`
	Email        string   `json:"email,omitzero" doc:"Promoted commits' email, verified on GitHub; kept when omitted."`
}

type setUpstreamInput struct {
	RepoPath
	Body setUpstreamRequest
}

type trackedBranch struct {
	Branch   string `json:"branch"`
	Local    string `json:"local" doc:"The Lyra branch's commit; empty when it doesn't exist."`
	Upstream string `json:"upstream" doc:"The GitHub branch's commit at the last sync; empty when it doesn't exist."`
	Ahead    int    `json:"ahead" doc:"Commits on the Lyra branch that the GitHub branch doesn't have."`
	Behind   int    `json:"behind" doc:"Commits on the GitHub branch that the Lyra branch doesn't have."`
}

type upstreamView struct {
	store.Upstream
	Branches []trackedBranch `json:"branches"`
}

type upstreamWrite struct {
	store.Upstream
	Branches []trackedBranch `json:"branches"`
	EventID  int64           `json:"event_id"`
}

type syncUpstreamRequest struct {
	Reset []string `json:"reset,omitzero" doc:"Tracked branches to move to GitHub's commit even when diverged; admin."`
}

type syncUpstreamInput struct {
	RepoPath
	Body syncUpstreamRequest
}

type branchSync struct {
	Branch   string `json:"branch"`
	Result   string `json:"result" enum:"created,unchanged,fast-forwarded,followed,reset,diverged,gone"`
	Previous string `json:"previous,omitempty" doc:"The Lyra branch's commit before the sync, when the sync moved it."`
	Local    string `json:"local"`
	Upstream string `json:"upstream"`
}

type syncedEvent struct {
	DefaultBranch string       `json:"default_branch"`
	Branches      []branchSync `json:"branches"`
}

type upstreamSync struct {
	DefaultBranch string       `json:"default_branch"`
	Branches      []branchSync `json:"branches"`
	EventID       int64        `json:"event_id"`
}

func (s *Server) upstreamURL(raw string) (string, error) {
	host := strings.TrimSuffix(s.config.GitHubURL, "/")
	path, found := strings.CutPrefix(raw, host+"/")
	owner, name, valid := strings.Cut(strings.TrimSuffix(strings.TrimSuffix(path, "/"), ".git"), "/")
	if !found || !valid || !repoNamePattern.MatchString(owner) || !repoNamePattern.MatchString(name) {
		return "", badRequest("the upstream must be " + host + "/<owner>/<repo>")
	}
	return host + "/" + owner + "/" + name + ".git", nil
}

func (s *Server) upstreamGitConfig(token []byte) []string {
	host := strings.TrimSuffix(s.config.GitHubURL, "/") + "/"
	scheme, _, _ := strings.Cut(host, "://")
	credential := base64.StdEncoding.EncodeToString(append([]byte("x-access-token:"), token...))
	return []string{
		"protocol.allow=never",
		"protocol." + scheme + ".allow=always",
		"credential.helper=",
		"http." + host + ".extraHeader=Authorization: Basic " + credential,
	}
}

func trackedBranches(upstream store.Upstream, defaultBranch string) []string {
	branches := []string{}
	if defaultBranch != "" {
		branches = append(branches, defaultBranch)
	}
	for _, branch := range upstream.Tracked {
		if !slices.Contains(branches, branch) {
			branches = append(branches, branch)
		}
	}
	return branches
}

func syncedBranches(ctx context.Context, db *store.Store, repo string) ([]string, error) {
	upstream, err := db.Upstream(ctx, repo)
	if errors.Is(err, store.ErrNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return trackedBranches(upstream, upstream.DefaultBranch), nil
}

func (s *Server) viewUpstream(ctx context.Context, upstream store.Upstream) (upstreamView, error) {
	dir := s.repoDir(upstream.Repo)
	view := upstreamView{Upstream: upstream, Branches: []trackedBranch{}}
	for _, branch := range trackedBranches(upstream, upstream.DefaultBranch) {
		local, _ := s.git.ResolveCommit(ctx, dir, "refs/heads/"+branch)
		remote, _ := s.git.ResolveCommit(ctx, dir, upstreamBranches+branch)
		tracked := trackedBranch{Branch: branch, Local: local, Upstream: remote}
		if local != "" && remote != "" {
			var err error
			if tracked.Ahead, tracked.Behind, err = s.git.AheadBehind(ctx, dir, remote, local); err != nil {
				return view, err
			}
		}
		view.Branches = append(view.Branches, tracked)
	}
	return view, nil
}

func (s *Server) handleGetUpstream(r *http.Request, input *RepoPath) (*body[upstreamView], error) {
	repo, err := s.lookupRepo(r, scopeRead, input.fullName())
	if err != nil {
		return nil, err
	}
	upstream, err := s.store.Upstream(r.Context(), repo.Name)
	if err != nil {
		return nil, missing(err, repo.Name+" has no upstream")
	}
	view, err := s.viewUpstream(r.Context(), upstream)
	if err != nil {
		return nil, err
	}
	return reply(view)
}

func (s *Server) upstreamToken(ctx context.Context, repo, token string) ([]byte, error) {
	if token != "" {
		return s.sealSecret([]byte(token))
	}
	existing, err := s.store.Upstream(ctx, repo)
	if errors.Is(err, store.ErrNotFound) {
		return nil, badRequest("a token is required to set an upstream")
	}
	return existing.Token, err
}

func (s *Server) handleSetUpstream(r *http.Request, input *setUpstreamInput) (*body[upstreamWrite], error) {
	ctx := r.Context()
	repo, err := s.lookupRepo(r, scopeAdmin, input.fullName())
	if err != nil {
		return nil, err
	}
	request := input.Body
	url, err := s.upstreamURL(request.URL)
	if err != nil {
		return nil, err
	}
	tracked := slices.Compact(slices.Sorted(slices.Values(request.Tracked)))
	for _, branch := range tracked {
		if !s.git.ValidRef(ctx, "refs/heads/"+branch) {
			return nil, badRequest(branch + " isn't a valid branch name")
		}
	}
	sealed, err := s.upstreamToken(ctx, repo.Name, request.Token)
	if err != nil {
		return nil, err
	}
	upstream, eventID, err := s.store.SetUpstream(ctx, identityFrom(r).actor, store.Upstream{
		Repo:         repo.Name,
		URL:          url,
		Tracked:      tracked,
		SyncInterval: request.SyncInterval,
		Token:        sealed,
	})
	if err != nil {
		return nil, err
	}
	if upstream, err = s.refreshSigner(ctx, upstream, request.Email); err != nil {
		return nil, err
	}
	view, err := s.viewUpstream(ctx, upstream)
	if err != nil {
		return nil, err
	}
	return reply(upstreamWrite{Upstream: view.Upstream, Branches: view.Branches, EventID: eventID})
}

func (s *Server) importUpstream(ctx context.Context, actor store.Actor, repo string, request setUpstreamRequest) error {
	url, err := s.upstreamURL(request.URL)
	if err != nil {
		return err
	}
	sealed, err := s.sealSecret([]byte(request.Token))
	if err != nil {
		return err
	}
	upstream := store.Upstream{Repo: repo, URL: url, Tracked: request.Tracked, SyncInterval: request.SyncInterval}
	upstream.Token = sealed
	if upstream, _, err = s.store.SetUpstream(ctx, actor, upstream); err == nil {
		if _, err = s.refreshSigner(ctx, upstream, request.Email); err == nil {
			_, err = s.syncUpstream(ctx, repo, actor, nil)
		}
	}
	if err == nil {
		return nil
	}
	if cleanup := s.store.DeleteRepo(ctx, repo); cleanup != nil {
		return cleanup
	}
	if cleanup := os.RemoveAll(s.repoDir(repo)); cleanup != nil {
		return cleanup
	}
	return conflict("importing from " + url + " failed, so the repository wasn't created: " + err.Error())
}

func (s *Server) handleDeleteUpstream(r *http.Request, input *RepoPath) (*body[deletedWithEvent], error) {
	ctx := r.Context()
	repo, err := s.lookupRepo(r, scopeAdmin, input.fullName())
	if err != nil {
		return nil, err
	}
	upstream, err := s.store.Upstream(ctx, repo.Name)
	if err != nil {
		return nil, missing(err, repo.Name+" has no upstream")
	}
	eventID, err := s.store.DeleteUpstream(ctx, identityFrom(r).actor, repo.Name)
	if err != nil {
		return nil, missing(err, repo.Name+" has no upstream")
	}
	s.removeGitHubSigningKey(ctx, upstream)
	dir := s.repoDir(repo.Name)
	refs, err := s.git.Refs(ctx, dir)
	if err != nil {
		return nil, err
	}
	for ref := range refs {
		if strings.HasPrefix(ref, "refs/upstream/") {
			if err := s.git.UpdateRef(ctx, dir, ref, "", ""); err != nil {
				return nil, err
			}
		}
	}
	return reply(deletedWithEvent{Deleted: repo.Name, EventID: eventID})
}

func (s *Server) handleSyncUpstream(r *http.Request, input *syncUpstreamInput) (*body[upstreamSync], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	if len(input.Body.Reset) > 0 && !identityFrom(r).can(scopeAdmin, repo.Name) {
		return nil, forbidden("resetting a tracked branch needs admin access to " + repo.Name)
	}
	result, err := s.syncUpstream(r.Context(), repo.Name, identityFrom(r).actor, input.Body.Reset)
	if err != nil {
		return nil, missing(err, repo.Name+" has no upstream")
	}
	return reply(result)
}

func (s *Server) syncUpstream(
	ctx context.Context,
	repo string,
	actor store.Actor,
	reset []string,
) (upstreamSync, error) {
	unlock := s.lockUpstream(repo)
	defer unlock()
	return s.syncLocked(ctx, repo, actor, reset)
}

func (s *Server) lockUpstream(repo string) func() {
	lock, _ := s.upstreams.LoadOrStore(repo, &sync.Mutex{})
	lock.(*sync.Mutex).Lock()
	return lock.(*sync.Mutex).Unlock
}

func (s *Server) syncLocked(ctx context.Context, repo string, actor store.Actor, reset []string) (upstreamSync, error) {
	upstream, err := s.store.Upstream(ctx, repo)
	if err != nil {
		return upstreamSync{}, err
	}
	synced, err := s.fetchUpstream(ctx, upstream, reset)
	if err != nil {
		if recordErr := s.store.RecordUpstreamSync(ctx, repo, upstream.DefaultBranch, err.Error()); recordErr != nil {
			return upstreamSync{}, recordErr
		}
		return upstreamSync{}, err
	}
	if err := s.store.RecordUpstreamSync(ctx, repo, synced.DefaultBranch, ""); err != nil {
		return upstreamSync{}, err
	}
	eventID, err := s.announceSync(ctx, repo, actor, synced)
	if err == nil {
		err = s.trackPromotions(ctx, upstream, actor)
	}
	return upstreamSync{DefaultBranch: synced.DefaultBranch, Branches: synced.Branches, EventID: eventID}, err
}

func (s *Server) trackPromotions(ctx context.Context, upstream store.Upstream, actor store.Actor) error {
	promotions, err := s.store.OpenedPromotions(ctx, upstream.Repo)
	if err != nil || len(promotions) == 0 {
		return err
	}
	token, err := s.openSecret(upstream.Token)
	if err != nil {
		return err
	}
	slug := s.githubSlug(upstream)
	for _, promotion := range promotions {
		var pull githubPull
		path := "/repos/" + slug + "/pulls/" + strconv.FormatInt(promotion.GitHubPull, 10)
		if err := s.github(ctx, token, http.MethodGet, path, nil, &pull); err != nil {
			return err
		}
		switch {
		case pull.Merged:
			promotion.Status = "merged"
			if _, _, err := s.store.UpdatePromotion(ctx, actor, promotion, "promotion.merged"); err != nil {
				return err
			}
			if err := s.closePromotedPull(ctx, actor, promotion, pull.MergeSHA); err != nil {
				return err
			}
		case pull.State == "closed":
			promotion.Status = "closed"
			if _, _, err := s.store.UpdatePromotion(ctx, actor, promotion, "promotion.closed"); err != nil {
				return err
			}
		}
	}
	return nil
}

func (s *Server) closePromotedPull(
	ctx context.Context,
	actor store.Actor,
	promotion store.Promotion,
	mergeSHA string,
) error {
	if promotion.Pull == 0 {
		return nil
	}
	pull, err := s.store.Pull(ctx, promotion.Repo, promotion.Pull)
	if err != nil || pull.State != stateOpen {
		return err
	}
	if _, err := s.store.MarkPullMerged(ctx, promotion.Repo, pull.Number, actor, mergeSHA, promotion.BaseSHA,
		"github"); err != nil {
		return err
	}
	stacked, err := s.store.Pulls(ctx, promotion.Repo, stateOpen)
	if err != nil {
		return err
	}
	for _, child := range stacked {
		if child.Base == pull.Head {
			if err := s.store.SetPullBase(ctx, promotion.Repo, child.Number, actor, pull.Base); err != nil {
				return err
			}
		}
	}
	return nil
}

func (s *Server) syncDueUpstreams(ctx context.Context, minute time.Time) {
	upstreams, err := s.store.Upstreams(ctx)
	if err != nil {
		slog.Error("upstream sync", "error", err)
		return
	}
	for _, upstream := range upstreams {
		interval := time.Duration(upstream.SyncInterval) * time.Minute
		if interval == 0 || upstream.SyncedAt != nil && minute.Sub(*upstream.SyncedAt) < interval-time.Second {
			continue
		}
		actor := store.Actor{User: lyraUser, Via: "schedule"}
		if _, err := s.syncUpstream(ctx, upstream.Repo, actor, nil); err != nil {
			slog.Warn("upstream sync", "repo", upstream.Repo, "error", err)
		}
	}
}

func (s *Server) fetchUpstream(ctx context.Context, upstream store.Upstream, reset []string) (syncedEvent, error) {
	synced := syncedEvent{Branches: []branchSync{}}
	token, err := s.openSecret(upstream.Token)
	if err != nil {
		return synced, err
	}
	dir := s.repoDir(upstream.Repo)
	config := s.upstreamGitConfig(token)
	before, err := s.git.Refs(ctx, dir)
	if err != nil {
		return synced, err
	}
	if synced.DefaultBranch, err = s.git.RemoteHead(ctx, dir, upstream.URL, config); err != nil {
		return synced, err
	}
	if err := s.git.Fetch(ctx, dir, upstream.URL, config, upstreamRefspecs...); err != nil {
		return synced, err
	}
	after, err := s.git.Refs(ctx, dir)
	if err != nil {
		return synced, err
	}
	branches := trackedBranches(upstream, synced.DefaultBranch)
	for _, branch := range reset {
		if !slices.Contains(branches, branch) {
			return synced, store.InvalidError(branch + " isn't a tracked branch")
		}
	}
	for _, branch := range branches {
		previous := before[upstreamBranches+branch]
		outcome, err := s.syncBranch(ctx, dir, branch, previous, after, slices.Contains(reset, branch))
		if err != nil {
			return synced, err
		}
		synced.Branches = append(synced.Branches, outcome)
	}
	if _, err := s.git.ResolveCommit(ctx, dir, "HEAD"); err != nil && synced.DefaultBranch != "" {
		err = s.git.SetHead(ctx, dir, synced.DefaultBranch)
		return synced, err
	}
	return synced, nil
}

func (s *Server) syncBranch(
	ctx context.Context,
	dir, branch, previous string,
	refs map[string]string,
	reset bool,
) (branchSync, error) {
	remote := refs[upstreamBranches+branch]
	local := refs["refs/heads/"+branch]
	outcome := branchSync{Branch: branch, Local: local, Upstream: remote}
	switch {
	case remote == "":
		outcome.Result = "gone"
		return outcome, nil
	case local == remote:
		outcome.Result = "unchanged"
		return outcome, nil
	case local == "":
		outcome.Result = "created"
	case reset:
		outcome.Result = "reset"
	default:
		forward, err := s.git.IsAncestor(ctx, dir, local, remote)
		if err != nil {
			return outcome, err
		}
		switch {
		case forward:
			outcome.Result = "fast-forwarded"
		case local == previous:
			outcome.Result = "followed"
		default:
			outcome.Result = "diverged"
			return outcome, nil
		}
	}
	expected := local
	if expected == "" {
		expected = strings.Repeat("0", len(remote))
	}
	if err := s.git.UpdateRef(ctx, dir, "refs/heads/"+branch, remote, expected); err != nil {
		return outcome, conflict(branch + " moved during the sync; sync again")
	}
	outcome.Previous, outcome.Local = local, remote
	return outcome, nil
}

func (s *Server) announceSync(ctx context.Context, repo string, actor store.Actor, synced syncedEvent) (int64, error) {
	eventID, err := s.store.AddEvent(ctx, "upstream.synced", repo, actor, synced)
	if err != nil {
		return 0, err
	}
	updates := []RefUpdate{}
	for _, branch := range synced.Branches {
		if !slices.Contains([]string{"created", "fast-forwarded", "followed", "reset"}, branch.Result) {
			continue
		}
		old := branch.Previous
		if old == "" {
			old = strings.Repeat("0", len(branch.Local))
		}
		updates = append(updates, RefUpdate{Ref: "refs/heads/" + branch.Branch, Old: old, New: branch.Local})
	}
	if len(updates) == 0 {
		return eventID, nil
	}
	if _, err := s.store.AddEvent(ctx, "push", repo, actor, PushEvent{Method: "upstream", Refs: updates}); err != nil {
		return eventID, err
	}
	dir := s.repoDir(repo)
	work := push{db: s.store, git: s.git, dir: dir, repo: repo, actor: actor, updates: updates}
	if _, _, err := work.syncPulls(ctx); err != nil {
		return eventID, err
	}
	if _, err := work.mergePulls(ctx, s.git.DefaultBranch(ctx, dir)); err != nil {
		return eventID, err
	}
	_, err = work.checkConflicts(ctx)
	return eventID, err
}
