package server

import (
	"context"
	"errors"
	"log/slog"
	"maps"
	"net/http"
	"os"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/muchobien/lyra/internal/store"
)

type setUpstreamRequest struct {
	URL          string `json:"url" doc:"A public GitHub repository, such as https://github.com/actions/checkout."`
	SyncInterval int64  `json:"sync_interval,omitzero" minimum:"0" doc:"Minutes between automatic syncs; 0 is off."`
}

type setUpstreamInput struct {
	RepoPath
	Body setUpstreamRequest
}

type upstreamWrite struct {
	store.Upstream
	EventID int64 `json:"event_id"`
}

type syncedEvent struct {
	DefaultBranch string      `json:"default_branch"`
	Refs          []RefUpdate `json:"refs" doc:"The branch and tags the sync moved."`
}

type upstreamSync struct {
	DefaultBranch string      `json:"default_branch"`
	Refs          []RefUpdate `json:"refs" doc:"The branch and tags the sync moved."`
	EventID       int64       `json:"event_id"`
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

func mirrored(ctx context.Context, db *store.Store, repo string) (bool, error) {
	_, err := db.Upstream(ctx, repo)
	if errors.Is(err, store.ErrNotFound) {
		return false, nil
	}
	return err == nil, err
}

func (s *Server) handleGetUpstream(r *http.Request, input *RepoPath) (*body[store.Upstream], error) {
	repo, err := s.lookupRepo(r, scopeRead, input.fullName())
	if err != nil {
		return nil, err
	}
	upstream, err := s.store.Upstream(r.Context(), repo.Name)
	if err != nil {
		return nil, missing(err, repo.Name+" has no upstream")
	}
	return reply(upstream)
}

func (s *Server) handleSetUpstream(r *http.Request, input *setUpstreamInput) (*body[upstreamWrite], error) {
	repo, err := s.lookupRepo(r, scopeAdmin, input.fullName())
	if err != nil {
		return nil, err
	}
	url, err := s.upstreamURL(input.Body.URL)
	if err != nil {
		return nil, err
	}
	upstream := store.Upstream{Repo: repo.Name, URL: url, SyncInterval: input.Body.SyncInterval}
	saved, eventID, err := s.store.SetUpstream(r.Context(), identityFrom(r).actor, upstream)
	if err != nil {
		return nil, err
	}
	return reply(upstreamWrite{Upstream: saved, EventID: eventID})
}

func (s *Server) importUpstream(ctx context.Context, actor store.Actor, repo string, request setUpstreamRequest) error {
	url, err := s.upstreamURL(request.URL)
	if err != nil {
		return err
	}
	upstream := store.Upstream{Repo: repo, URL: url, SyncInterval: request.SyncInterval}
	if _, _, err = s.store.SetUpstream(ctx, actor, upstream); err == nil {
		_, err = s.syncUpstream(ctx, repo, actor)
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
	repo, err := s.lookupRepo(r, scopeAdmin, input.fullName())
	if err != nil {
		return nil, err
	}
	eventID, err := s.store.DeleteUpstream(r.Context(), identityFrom(r).actor, repo.Name)
	if err != nil {
		return nil, missing(err, repo.Name+" has no upstream")
	}
	return reply(deletedWithEvent{Deleted: repo.Name, EventID: eventID})
}

func (s *Server) handleSyncUpstream(r *http.Request, input *RepoPath) (*body[upstreamSync], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	result, err := s.syncUpstream(r.Context(), repo.Name, identityFrom(r).actor)
	if err != nil {
		return nil, missing(err, repo.Name+" has no upstream")
	}
	return reply(result)
}

func (s *Server) syncUpstream(ctx context.Context, repo string, actor store.Actor) (upstreamSync, error) {
	lock, _ := s.upstreams.LoadOrStore(repo, &sync.Mutex{})
	lock.(*sync.Mutex).Lock()
	defer lock.(*sync.Mutex).Unlock()
	upstream, err := s.store.Upstream(ctx, repo)
	if err != nil {
		return upstreamSync{}, err
	}
	synced, err := s.fetchUpstream(ctx, upstream)
	if err != nil {
		return upstreamSync{}, errors.Join(
			err, s.store.RecordUpstreamSync(ctx, repo, upstream.DefaultBranch, err.Error()),
		)
	}
	if err := s.store.RecordUpstreamSync(ctx, repo, synced.DefaultBranch, ""); err != nil {
		return upstreamSync{}, err
	}
	eventID, err := s.store.AddEvent(ctx, "upstream.synced", repo, actor, synced)
	return upstreamSync{DefaultBranch: synced.DefaultBranch, Refs: synced.Refs, EventID: eventID}, err
}

func (s *Server) fetchUpstream(ctx context.Context, upstream store.Upstream) (syncedEvent, error) {
	synced := syncedEvent{Refs: []RefUpdate{}}
	dir := s.repoDir(upstream.Repo)
	scheme, _, _ := strings.Cut(upstream.URL, "://")
	config := []string{"protocol.allow=never", "protocol." + scheme + ".allow=always"}
	before, err := s.git.Refs(ctx, dir)
	if err != nil {
		return synced, err
	}
	branch, err := s.git.RemoteHead(ctx, dir, upstream.URL, config)
	if err != nil {
		return synced, err
	}
	if branch == "" {
		return synced, conflict(upstream.URL + " has no default branch")
	}
	synced.DefaultBranch = branch
	ref := "refs/heads/" + branch
	refspec := ref + ":" + ref
	first := upstream.DefaultBranch == ""
	if !first {
		refspec = "+" + refspec
	}
	err = s.git.Fetch(ctx, dir, upstream.URL, config, refspec, "+refs/tags/*:refs/tags/*")
	if err != nil && first && before[ref] != "" {
		return synced, conflict("the first sync couldn't fast-forward " + branch +
			"; it may have commits GitHub doesn't: " + err.Error())
	}
	if err != nil {
		return synced, err
	}
	if s.git.DefaultBranch(ctx, dir) != branch {
		if err := s.git.SetHead(ctx, dir, branch); err != nil {
			return synced, err
		}
	}
	after, err := s.git.Refs(ctx, dir)
	if err != nil {
		return synced, err
	}
	for _, name := range slices.Sorted(maps.Keys(after)) {
		if name != ref && !strings.HasPrefix(name, "refs/tags/") || before[name] == after[name] {
			continue
		}
		old := before[name]
		if old == "" {
			old = strings.Repeat("0", len(after[name]))
		}
		synced.Refs = append(synced.Refs, RefUpdate{Ref: name, Old: old, New: after[name]})
	}
	return synced, nil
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
		if _, err := s.syncUpstream(ctx, upstream.Repo, actor); err != nil {
			slog.Warn("upstream sync", "repo", upstream.Repo, "error", err)
		}
	}
}
