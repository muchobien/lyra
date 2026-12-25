package store

import (
	"context"
	"database/sql"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

type Upstream struct {
	Repo          string     `json:"repo"`
	URL           string     `json:"url"`
	DefaultBranch string     `json:"default_branch" doc:"GitHub's default branch at the last successful sync."`
	SyncInterval  int64      `json:"sync_interval" doc:"Minutes between automatic syncs; 0 syncs only on request."`
	SyncedAt      *time.Time `json:"synced_at"`
	SyncError     string     `json:"sync_error"`
	User          string     `json:"user"`
	CreatedAt     time.Time  `json:"created_at"`
}

type upstreamSetEvent struct {
	SyncInterval int64  `json:"sync_interval"`
	URL          string `json:"url"`
}

func upstreamFromRow(row queries.Upstream) Upstream {
	upstream := Upstream{
		Repo:          row.Repo,
		URL:           row.Url,
		DefaultBranch: row.DefaultBranch,
		SyncInterval:  row.SyncInterval,
		SyncError:     row.SyncError,
		User:          row.User,
		CreatedAt:     row.CreatedAt,
	}
	if row.SyncedAt.Valid {
		upstream.SyncedAt = &row.SyncedAt.Time
	}
	return upstream
}

func (s *Store) SetUpstream(ctx context.Context, actor Actor, upstream Upstream) (Upstream, int64, error) {
	var saved Upstream
	var eventID int64
	err := s.inTx(ctx, func(q *queries.Queries) error {
		row, err := q.SetUpstream(ctx, queries.SetUpstreamParams{
			Repo:         upstream.Repo,
			Url:          upstream.URL,
			SyncInterval: upstream.SyncInterval,
			User:         actor.User,
			CreatedAt:    now(),
		})
		if err != nil {
			return err
		}
		saved = upstreamFromRow(row)
		eventID, err = addEvent(ctx, q, "upstream.set", upstream.Repo, 0, actor, upstreamSetEvent{
			SyncInterval: upstream.SyncInterval,
			URL:          upstream.URL,
		})
		return err
	})
	return saved, eventID, err
}

func (s *Store) Upstream(ctx context.Context, repo string) (Upstream, error) {
	row, err := s.queries.GetUpstream(ctx, repo)
	if err != nil {
		return Upstream{}, notFound(err)
	}
	return upstreamFromRow(row), nil
}

func (s *Store) Upstreams(ctx context.Context) ([]Upstream, error) {
	rows, err := s.queries.ListUpstreams(ctx)
	if err != nil {
		return nil, err
	}
	upstreams := []Upstream{}
	for _, row := range rows {
		upstreams = append(upstreams, upstreamFromRow(row))
	}
	return upstreams, nil
}

func (s *Store) DeleteUpstream(ctx context.Context, actor Actor, repo string) (int64, error) {
	var eventID int64
	err := s.inTx(ctx, func(q *queries.Queries) error {
		if err := deleted(q.DeleteUpstream(ctx, repo)); err != nil {
			return err
		}
		var err error
		eventID, err = addEvent(ctx, q, "upstream.delete", repo, 0, actor, struct{}{})
		return err
	})
	return eventID, err
}

func (s *Store) RecordUpstreamSync(ctx context.Context, repo, defaultBranch, syncError string) error {
	return s.queries.RecordUpstreamSync(ctx, queries.RecordUpstreamSyncParams{
		DefaultBranch: defaultBranch,
		SyncedAt:      sql.NullTime{Time: now(), Valid: true},
		SyncError:     syncError,
		Repo:          repo,
	})
}
