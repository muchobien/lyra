package server

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"net/http"
	"slices"
	"strings"

	"github.com/muchobien/lyra/internal/store"
)

type stackPull struct {
	Number    int64    `json:"number"`
	Title     string   `json:"title"`
	Head      string   `json:"head"`
	Base      string   `json:"base"`
	HeadSHA   string   `json:"head_sha"`
	Checks    string   `json:"checks" doc:"State of the checks on the head commit."`
	Conflicts []string `json:"conflicts" doc:"Files that conflict with its base."`
	Blocked   []string `json:"blocked" doc:"Why it can't be merged into its base now."`
}

type stackMergeRequest struct {
	HeadSHA      string `json:"head_sha,omitzero" doc:"Refuse the merge unless the top head branch is at this commit."`
	DeleteBranch bool   `json:"delete_branch,omitzero" doc:"Delete each merged head branch."`
}

type stackMergeInput struct {
	ItemPath
	Body stackMergeRequest
}

type stackMergeResult struct {
	Pulls   []store.Pull `json:"pulls" doc:"The merged pull requests, bottom first."`
	EventID int64        `json:"event_id"`
}

type stackMerge struct {
	pull store.Pull
	plan mergePlan
	sha  string
}

func stackPath(open []store.Pull, pull store.Pull) []store.Pull {
	byHead := map[string]store.Pull{}
	for _, candidate := range open {
		byHead[candidate.Head] = candidate
	}
	path := []store.Pull{pull}
	seen := map[int64]bool{pull.Number: true}
	for {
		parent, found := byHead[path[0].Base]
		if !found || seen[parent.Number] {
			return path
		}
		seen[parent.Number] = true
		path = append([]store.Pull{parent}, path...)
	}
}

func stackOf(open []store.Pull, pull store.Pull) []store.Pull {
	stack := stackPath(open, pull)
	seen := map[int64]bool{}
	for _, member := range stack {
		seen[member.Number] = true
	}
	for {
		top := stack[len(stack)-1]
		next := slices.IndexFunc(open, func(child store.Pull) bool {
			return child.Base == top.Head && !seen[child.Number]
		})
		if next < 0 {
			break
		}
		seen[open[next].Number] = true
		stack = append(stack, open[next])
	}
	if len(stack) == 1 {
		return []store.Pull{}
	}
	return stack
}

func (s *Server) checkLinearStack(ctx context.Context, repo string, number int64, base string) error {
	open, err := s.store.Pulls(ctx, repo, stateOpen)
	if err != nil {
		return err
	}
	open = sortedPulls(open)
	parent := slices.IndexFunc(open, func(candidate store.Pull) bool {
		return candidate.Head == base && candidate.Number != number
	})
	if parent < 0 {
		return nil
	}
	child := slices.IndexFunc(open, func(candidate store.Pull) bool {
		return candidate.Base == base && candidate.Number != number
	})
	if child < 0 {
		return nil
	}
	stack := stackOf(open, open[parent])
	return conflict(fmt.Sprintf(
		"#%d is already stacked on #%d (%s) and stacks are linear; base it on %s, the top of the stack",
		open[child].Number, open[parent].Number, base, stack[len(stack)-1].Head,
	))
}

func (s *Server) pullStack(ctx context.Context, repo string, pull store.Pull) ([]stackPull, error) {
	stack := []stackPull{}
	if pull.State != stateOpen {
		return stack, nil
	}
	open, err := s.store.Pulls(ctx, repo, stateOpen)
	if err != nil {
		return stack, err
	}
	for _, member := range stackOf(sortedPulls(open), pull) {
		checks, err := s.store.Checks(ctx, repo, member.HeadSHA)
		if err != nil {
			return stack, err
		}
		entry := stackPull{
			Number:    member.Number,
			Title:     member.Title,
			Head:      member.Head,
			Base:      member.Base,
			HeadSHA:   member.HeadSHA,
			Checks:    checks.State,
			Conflicts: []string{},
			Blocked:   []string{},
		}
		plan, problem := s.mergeStatus(ctx, repo, member)
		if plan != nil {
			entry.Conflicts, entry.Blocked = plan.Conflicts, plan.Blocked
		}
		if problem != "" {
			entry.Blocked = append(entry.Blocked, problem)
		}
		stack = append(stack, entry)
	}
	return stack, nil
}

func (s *Server) handleGetPullStack(r *http.Request, input *ItemPath) (*body[[]stackPull], error) {
	repo, pull, err := s.lookupPull(r, *input)
	if err != nil {
		return nil, err
	}
	stack, err := s.pullStack(r.Context(), repo.Name, pull)
	if err != nil {
		return nil, err
	}
	return reply(stack)
}

func (s *Server) stackMergePolicy(
	ctx context.Context,
	repo, trunk string,
	path []store.Pull,
	request stackMergeRequest,
) (branchPolicy, error) {
	synced, err := syncedBranches(ctx, s.store, repo)
	if err != nil {
		return branchPolicy{}, err
	}
	if slices.Contains(synced, trunk) {
		return branchPolicy{}, conflict(trunk + " is synced from GitHub; promote the pull requests instead")
	}
	rules, err := s.store.Rules(ctx, repo)
	if err != nil {
		return branchPolicy{}, err
	}
	policy := policyFor(rules, trunk)
	if len(policy.methods) > 0 && !slices.Contains(policy.methods, methodSquash) {
		return policy, conflict("branch rules for " + trunk + " allow only " + strings.Join(policy.methods, ", "))
	}
	for _, member := range path {
		if protected := policyFor(rules, member.Head); request.DeleteBranch && protected.forbidDeletion {
			return policy, conflict("branch rule " + strings.Join(protected.rules, ", ") + " protects " +
				member.Head + " from deletion; merge without deleting it")
		}
	}
	return policy, nil
}

func (s *Server) planStackMember(
	r *http.Request,
	repo string,
	member store.Pull,
	base string,
	policy branchPolicy,
) (stackMerge, error) {
	ctx := r.Context()
	dir := s.repoDir(repo)
	merge := stackMerge{pull: member, plan: mergePlan{BaseSHA: base}}
	head, err := s.git.ResolveCommit(ctx, dir, "refs/heads/"+member.Head)
	if err != nil {
		return merge, store.InvalidError("branch " + member.Head + " no longer exists")
	}
	merge.plan.HeadSHA = head
	if merge.plan.MergeBase, err = pullMergeBase(ctx, s.git, dir, member, base, head); err != nil {
		return merge, store.InvalidError(member.Head + " shares no history with " + member.Base)
	}
	merge.plan.tree, merge.plan.Conflicts, err = s.git.MergeTreeFrom(ctx, dir, merge.plan.MergeBase, base, head)
	if err != nil {
		return merge, err
	}
	if len(merge.plan.Conflicts) > 0 {
		return merge, conflict(fmt.Sprintf("merging #%d (%s) conflicts in %s",
			member.Number, member.Head, strings.Join(merge.plan.Conflicts, ", ")))
	}
	blocked, err := s.planBlocks(ctx, repo, member, merge.plan, policy)
	if err != nil {
		return merge, err
	}
	if len(blocked) > 0 {
		return merge, conflict(fmt.Sprintf("#%d: %s", member.Number, strings.Join(blocked, "; ")))
	}
	merge.sha, err = s.squashCommit(r, dir, member, merge.plan, mergeRequest{Method: methodSquash})
	return merge, err
}

func (s *Server) planStackMerge(
	r *http.Request,
	repo string,
	pull store.Pull,
	request stackMergeRequest,
) ([]stackMerge, error) {
	ctx := r.Context()
	if pull.State != stateOpen {
		return nil, store.InvalidError(fmt.Sprintf("pull request #%d is %s", pull.Number, pull.State))
	}
	open, err := s.store.Pulls(ctx, repo, stateOpen)
	if err != nil {
		return nil, err
	}
	path := stackPath(sortedPulls(open), pull)
	trunk := path[0].Base
	policy, err := s.stackMergePolicy(ctx, repo, trunk, path, request)
	if err != nil {
		return nil, err
	}
	base, err := s.git.ResolveCommit(ctx, s.repoDir(repo), "refs/heads/"+trunk)
	if err != nil {
		return nil, store.InvalidError("branch " + trunk + " no longer exists")
	}
	merges := []stackMerge{}
	fork := ""
	for _, member := range path {
		if fork != "" {
			member.ForkSHA = fork
		}
		merge, err := s.planStackMember(r, repo, member, base, policy)
		if err != nil {
			return nil, err
		}
		merges = append(merges, merge)
		base, fork = merge.sha, merge.plan.HeadSHA
	}
	if top := merges[len(merges)-1].plan.HeadSHA; request.HeadSHA != "" && request.HeadSHA != top {
		return nil, conflict(fmt.Sprintf("%s is at %s, not %s", pull.Head, top, request.HeadSHA))
	}
	return merges, nil
}

func sortedPulls(pulls []store.Pull) []store.Pull {
	slices.SortFunc(pulls, func(first, second store.Pull) int { return int(first.Number - second.Number) })
	return pulls
}

func (s *Server) recordStackMember(
	ctx context.Context,
	repo, trunk string,
	actor store.Actor,
	merge stackMerge,
) (int64, error) {
	dir := s.repoDir(repo)
	member, head := merge.pull, merge.plan.HeadSHA
	if head != member.HeadSHA {
		if err := s.git.UpdateRef(ctx, dir, pullRef(member.Number), head, ""); err != nil {
			return 0, err
		}
		if _, err := s.store.SyncPull(ctx, repo, member.Number, actor, head, member.BaseSHA); err != nil {
			return 0, err
		}
	}
	eventID, err := s.store.MarkPullMerged(ctx, repo, member.Number, actor, merge.sha, merge.plan.MergeBase,
		methodSquash)
	if err != nil {
		return eventID, err
	}
	_, err = s.store.RetargetPulls(ctx, repo, actor, member.Head, trunk, head)
	return eventID, err
}

func (s *Server) finishStackMerge(
	r *http.Request,
	repo string,
	merges []stackMerge,
	request stackMergeRequest,
) (int64, error) {
	ctx := r.Context()
	actor := identityFrom(r).actor
	dir := s.repoDir(repo)
	trunk, oldTrunk, newTrunk := merges[0].pull.Base, merges[0].plan.BaseSHA, merges[len(merges)-1].sha
	if err := s.git.UpdateRef(ctx, dir, "refs/heads/"+trunk, newTrunk, oldTrunk); err != nil {
		return 0, conflict(trunk + " moved while merging; try again")
	}
	updates := []RefUpdate{{Ref: "refs/heads/" + trunk, Old: oldTrunk, New: newTrunk}}
	var eventID int64
	failures := []error{}
	for _, merge := range merges {
		recorded, err := s.recordStackMember(ctx, repo, trunk, actor, merge)
		if err != nil {
			failures = append(failures, err)
		}
		eventID = cmp.Or(recorded, eventID)
		head := merge.plan.HeadSHA
		if request.DeleteBranch && s.git.UpdateRef(ctx, dir, "refs/heads/"+merge.pull.Head, "", head) == nil {
			updates = append(updates, RefUpdate{
				Ref: "refs/heads/" + merge.pull.Head, Old: head, New: strings.Repeat("0", len(head)),
			})
		}
	}
	pushed := PushEvent{Method: methodSquash, Pull: merges[len(merges)-1].pull.Number, Refs: updates}
	if _, err := s.store.AddEvent(ctx, "push", repo, actor, pushed); err != nil {
		failures = append(failures, err)
	}
	if trunk == s.git.DefaultBranch(ctx, dir) {
		for _, merge := range merges {
			text := merge.pull.Title + "\n" + merge.pull.Body
			if _, err := closeReferenced(ctx, s.store, repo, actor, text, merge.sha); err != nil {
				failures = append(failures, err)
			}
		}
	}
	_, err := ProcessPush(ctx, s.store, s.git, dir, repo, actor, updates, s.runsWorkflows(ctx, repo))
	return eventID, errors.Join(append(failures, err)...)
}

func (s *Server) handleMergePullStack(r *http.Request, input *stackMergeInput) (*body[stackMergeResult], error) {
	ctx := r.Context()
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	pull, err := s.store.Pull(ctx, repo.Name, input.Number)
	if err != nil {
		return nil, missing(err, "pull request not found")
	}
	merges, err := s.planStackMerge(r, repo.Name, pull, input.Body)
	if err != nil {
		return nil, err
	}
	result := stackMergeResult{Pulls: []store.Pull{}}
	if result.EventID, err = s.finishStackMerge(r, repo.Name, merges, input.Body); err != nil {
		return nil, err
	}
	for _, merge := range merges {
		merged, err := s.store.Pull(ctx, repo.Name, merge.pull.Number)
		if err != nil {
			return nil, err
		}
		result.Pulls = append(result.Pulls, merged)
	}
	return reply(result)
}
