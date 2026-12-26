package store

import (
	"context"
	"database/sql"
	"errors"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

type RunArtifact struct {
	ID        int64      `json:"id"`
	JobID     int64      `json:"job_id"`
	Name      string     `json:"name"`
	Size      int64      `json:"size"`
	SHA256    string     `json:"sha256"`
	CreatedAt time.Time  `json:"created_at"`
	ExpiresAt *time.Time `json:"expires_at"`
	RunID     int64      `json:"-"`
	Repo      string     `json:"-"`
	Object    string     `json:"-"`
	Status    string     `json:"-"`
}

func runArtifactFromRow(row queries.RunArtifact) RunArtifact {
	return RunArtifact{
		ID:        row.ID,
		JobID:     row.JobID,
		Name:      row.Name,
		Size:      row.Size,
		SHA256:    row.Sha256,
		CreatedAt: row.CreatedAt,
		ExpiresAt: nullTime(row.ExpiresAt),
		RunID:     row.RunID,
		Object:    row.Object,
		Status:    row.Status,
	}
}

func (s *Store) CreateRunArtifact(ctx context.Context, artifact RunArtifact) (RunArtifact, *RunArtifact, error) {
	var created RunArtifact
	var replaced *RunArtifact
	err := s.inTx(ctx, func(q *queries.Queries) error {
		existing, err := q.GetRunArtifactByName(ctx, queries.GetRunArtifactByNameParams{
			RunID: artifact.RunID,
			Name:  artifact.Name,
		})
		switch {
		case err == nil && existing.Status == "ready" && existing.JobID != artifact.JobID:
			return ErrExists
		case err == nil:
			old := runArtifactFromRow(existing)
			replaced = &old
			if err := deleted(q.DeleteRunArtifact(ctx, existing.ID)); err != nil {
				return err
			}
		case !errors.Is(err, sql.ErrNoRows):
			return err
		}
		expires := sql.NullTime{}
		if artifact.ExpiresAt != nil {
			expires = sql.NullTime{Time: artifact.ExpiresAt.UTC(), Valid: true}
		}
		row, err := q.CreateRunArtifact(ctx, queries.CreateRunArtifactParams{
			RunID:     artifact.RunID,
			JobID:     artifact.JobID,
			Name:      artifact.Name,
			Object:    artifact.Object,
			CreatedAt: now(),
			ExpiresAt: expires,
		})
		created = runArtifactFromRow(row)
		return err
	})
	return created, replaced, err
}

func (s *Store) RunArtifact(ctx context.Context, runID int64, name string) (RunArtifact, error) {
	row, err := s.queries.GetRunArtifactByName(ctx, queries.GetRunArtifactByNameParams{RunID: runID, Name: name})
	if err != nil {
		return RunArtifact{}, notFound(err)
	}
	return runArtifactFromRow(row), nil
}

func (s *Store) RunArtifactByID(ctx context.Context, id int64) (RunArtifact, error) {
	row, err := s.queries.GetRunArtifact(ctx, id)
	if err != nil {
		return RunArtifact{}, notFound(err)
	}
	return runArtifactFromRow(row), nil
}

func (s *Store) RunArtifacts(ctx context.Context, runID int64) ([]RunArtifact, error) {
	rows, err := s.queries.ListRunArtifacts(ctx, runID)
	if err != nil {
		return nil, err
	}
	artifacts := []RunArtifact{}
	for _, row := range rows {
		artifacts = append(artifacts, runArtifactFromRow(row))
	}
	return artifacts, nil
}

func (s *Store) UpdateRunArtifact(ctx context.Context, artifact RunArtifact) error {
	return s.queries.UpdateRunArtifact(ctx, queries.UpdateRunArtifactParams{
		Size:   artifact.Size,
		Sha256: artifact.SHA256,
		Status: artifact.Status,
		ID:     artifact.ID,
	})
}

func (s *Store) DeleteRunArtifact(ctx context.Context, id int64) error {
	return deleted(s.queries.DeleteRunArtifact(ctx, id))
}

func (s *Store) ExpiredRunArtifacts(ctx context.Context, before, pendingBefore time.Time) ([]RunArtifact, error) {
	rows, err := s.queries.ListExpiredRunArtifacts(ctx, queries.ListExpiredRunArtifactsParams{
		ExpiresAt: sql.NullTime{Time: before, Valid: true},
		CreatedAt: pendingBefore,
	})
	if err != nil {
		return nil, err
	}
	artifacts := []RunArtifact{}
	for _, row := range rows {
		artifact := runArtifactFromRow(queries.RunArtifact{
			ID:        row.ID,
			RunID:     row.RunID,
			JobID:     row.JobID,
			Name:      row.Name,
			Object:    row.Object,
			Size:      row.Size,
			Sha256:    row.Sha256,
			Status:    row.Status,
			CreatedAt: row.CreatedAt,
			ExpiresAt: row.ExpiresAt,
		})
		artifact.Repo = row.Repo
		artifacts = append(artifacts, artifact)
	}
	return artifacts, nil
}
