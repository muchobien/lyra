package server

import (
	"context"
	"net/http"
	"slices"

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

func stackOf(open []store.Pull, pull store.Pull) []store.Pull {
	byHead := map[string]store.Pull{}
	for _, candidate := range open {
		byHead[candidate.Head] = candidate
	}
	bottom := pull
	seen := map[int64]bool{bottom.Number: true}
	for {
		parent, found := byHead[bottom.Base]
		if !found || seen[parent.Number] {
			break
		}
		seen[parent.Number] = true
		bottom = parent
	}
	stack := []store.Pull{}
	visited := map[int64]bool{}
	var walk func(store.Pull)
	walk = func(node store.Pull) {
		visited[node.Number] = true
		stack = append(stack, node)
		for _, child := range open {
			if child.Base == node.Head && !visited[child.Number] {
				walk(child)
			}
		}
	}
	walk(bottom)
	if len(stack) == 1 {
		return []store.Pull{}
	}
	return stack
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
	slices.SortFunc(open, func(first, second store.Pull) int { return int(first.Number - second.Number) })
	for _, member := range stackOf(open, pull) {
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
