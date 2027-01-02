package store

import (
	"context"
	"crypto/rand"
	"database/sql"
	"errors"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

const artifactAlphabet = "0123456789abcdefghjkmnpqrstvwxyz"

type Artifact struct {
	ID          string            `json:"id"`
	Repo        string            `json:"repo" doc:"Empty when the artifact belongs to no repository."`
	Pull        int64             `json:"pull" doc:"Pull request number, or 0."`
	Name        string            `json:"name" doc:"Identifies the artifact within its pull request."`
	Title       string            `json:"title"`
	Description string            `json:"description"`
	Pinned      bool              `json:"pinned"`
	Database    bool              `json:"database" doc:"Whether the artifact keeps documents."`
	CreatedAt   time.Time         `json:"created_at"`
	UpdatedAt   time.Time         `json:"updated_at"`
	URL         string            `json:"url" doc:"Serves the latest version."`
	LyraURL     string            `json:"lyra_url" doc:"Its page in Lyra, with its comments."`
	Versions    []ArtifactVersion `json:"versions" doc:"Newest first."`
}

type ArtifactVersion struct {
	ID        string    `json:"id"`
	Number    int64     `json:"number"`
	Commit    string    `json:"commit" doc:"The commit the version was made for, or empty."`
	Note      string    `json:"note"`
	Size      int64     `json:"size"`
	Files     int64     `json:"files"`
	Publisher Actor     `json:"publisher"`
	CreatedAt time.Time `json:"created_at"`
	URL       string    `json:"url" doc:"Always serves this version."`
}

type ArtifactFile struct {
	Path   string
	Size   int64
	SHA256 string
}

type artifactEvent struct {
	Artifact string `json:"artifact"`
	Title    string `json:"title"`
	Name     string `json:"name,omitempty"`
	Version  int64  `json:"version,omitzero"`
}

func artifactID() string {
	id := make([]byte, 12)
	rand.Read(id)
	for index, value := range id {
		id[index] = artifactAlphabet[int(value)%len(artifactAlphabet)]
	}
	return "art" + string(id)
}

func artifactFromRow(row queries.Artifact) Artifact {
	return Artifact{
		ID:          row.ID,
		Repo:        row.Repo.String,
		Pull:        row.Pull,
		Name:        row.Name,
		Title:       row.Title,
		Description: row.Description,
		Pinned:      row.Pinned,
		Database:    row.Database,
		CreatedAt:   row.CreatedAt,
		UpdatedAt:   row.UpdatedAt,
		Versions:    []ArtifactVersion{},
	}
}

func artifactVersionFromRow(row queries.ArtifactVersion) ArtifactVersion {
	return ArtifactVersion{
		ID:     row.ID,
		Number: row.Number,
		Commit: row.CommitSha,
		Note:   row.Note,
		Size:   row.Size,
		Files:  row.Files,
		Publisher: Actor{
			User: row.User, Via: row.Via, Agent: row.Agent, Session: row.Session, Machine: row.Machine, Chat: row.Chat,
		},
		CreatedAt: row.CreatedAt,
	}
}

func getArtifact(ctx context.Context, q *queries.Queries, id string) (Artifact, error) {
	row, err := q.GetArtifact(ctx, id)
	if err != nil {
		return Artifact{}, notFound(err)
	}
	artifact := artifactFromRow(row)
	versions, err := q.ListArtifactVersions(ctx, id)
	for _, version := range versions {
		artifact.Versions = append(artifact.Versions, artifactVersionFromRow(version))
	}
	return artifact, err
}

func (s *Store) Artifact(ctx context.Context, id string) (Artifact, error) {
	return getArtifact(ctx, s.queries, id)
}

func (s *Store) Artifacts(ctx context.Context) ([]Artifact, error) {
	rows, err := s.queries.ListArtifacts(ctx)
	if err != nil {
		return nil, err
	}
	versions, err := s.queries.ListAllArtifactVersions(ctx)
	if err != nil {
		return nil, err
	}
	byArtifact := map[string][]ArtifactVersion{}
	for _, version := range versions {
		byArtifact[version.ArtifactID] = append(byArtifact[version.ArtifactID], artifactVersionFromRow(version))
	}
	artifacts := []Artifact{}
	for _, row := range rows {
		artifact := artifactFromRow(row)
		artifact.Versions = append(artifact.Versions, byArtifact[row.ID]...)
		artifacts = append(artifacts, artifact)
	}
	return artifacts, nil
}

func createArtifact(ctx context.Context, q *queries.Queries, artifact Artifact) (Artifact, error) {
	if artifact.Title == "" {
		artifact.Title = artifact.Name
	}
	if artifact.ID == "" {
		artifact.ID = artifactID()
		artifact.CreatedAt = now()
		artifact.UpdatedAt = artifact.CreatedAt
	}
	return artifact, q.CreateArtifact(ctx, queries.CreateArtifactParams{
		ID:          artifact.ID,
		Repo:        sql.NullString{String: artifact.Repo, Valid: artifact.Repo != ""},
		Pull:        artifact.Pull,
		Name:        artifact.Name,
		Title:       artifact.Title,
		Description: artifact.Description,
		Database:    artifact.Database,
		CreatedAt:   artifact.CreatedAt,
		UpdatedAt:   artifact.UpdatedAt,
	})
}

func publishedArtifact(ctx context.Context, q *queries.Queries, wanted Artifact) (Artifact, error) {
	if wanted.ID == "" {
		row, err := q.GetPullArtifact(ctx, queries.GetPullArtifactParams{
			Repo: sql.NullString{String: wanted.Repo, Valid: wanted.Repo != ""},
			Pull: wanted.Pull,
			Name: wanted.Name,
		})
		if errors.Is(err, sql.ErrNoRows) {
			return createArtifact(ctx, q, wanted)
		}
		if err != nil {
			return Artifact{}, err
		}
		wanted.ID = row.ID
	}
	existing, err := getArtifact(ctx, q, wanted.ID)
	if err != nil {
		return existing, err
	}
	if wanted.Title != "" {
		existing.Title = wanted.Title
	}
	if wanted.Description != "" {
		existing.Description = wanted.Description
	}
	if wanted.Database {
		existing.Database = true
	}
	existing.UpdatedAt = now()
	return existing, updateArtifact(ctx, q, existing)
}

func updateArtifact(ctx context.Context, q *queries.Queries, artifact Artifact) error {
	return q.UpdateArtifact(ctx, queries.UpdateArtifactParams{
		Title:       artifact.Title,
		Description: artifact.Description,
		Pinned:      artifact.Pinned,
		Database:    artifact.Database,
		UpdatedAt:   artifact.UpdatedAt,
		ID:          artifact.ID,
	})
}

func createArtifactVersion(
	ctx context.Context,
	q *queries.Queries,
	actor Actor,
	artifact string,
	version ArtifactVersion,
	files []ArtifactFile,
) error {
	if version.ID == "" {
		version.ID = artifactID()
		version.CreatedAt = now()
	}
	for _, file := range files {
		version.Size += file.Size
	}
	err := q.CreateArtifactVersion(ctx, queries.CreateArtifactVersionParams{
		ID:         version.ID,
		ArtifactID: artifact,
		Number:     version.Number,
		CommitSha:  version.Commit,
		Note:       version.Note,
		Size:       version.Size,
		Files:      int64(len(files)),
		User:       actor.User,
		Via:        actor.Via,
		Agent:      actor.Agent,
		Session:    actor.Session,
		Machine:    actor.Machine,
		Chat:       actor.Chat,
		CreatedAt:  version.CreatedAt,
	})
	if err != nil {
		return err
	}
	for _, file := range files {
		err := q.CreateArtifactFile(ctx, queries.CreateArtifactFileParams{
			VersionID: version.ID,
			Path:      file.Path,
			Size:      file.Size,
			Sha256:    file.SHA256,
		})
		if err != nil {
			return err
		}
	}
	return nil
}

func (s *Store) PublishArtifact(
	ctx context.Context,
	actor Actor,
	artifact Artifact,
	version ArtifactVersion,
	files []ArtifactFile,
) (Artifact, int64, error) {
	var published Artifact
	var eventID int64
	err := s.inTx(ctx, func(q *queries.Queries) error {
		found, err := publishedArtifact(ctx, q, artifact)
		if err != nil {
			return err
		}
		version.Number = 1
		if len(found.Versions) > 0 {
			version.Number = found.Versions[0].Number + 1
		}
		if err := createArtifactVersion(ctx, q, actor, found.ID, version, files); err != nil {
			return err
		}
		if published, err = getArtifact(ctx, q, found.ID); err != nil {
			return err
		}
		data := artifactEvent{
			Artifact: published.ID,
			Title:    published.Title,
			Name:     published.Name,
			Version:  version.Number,
		}
		eventID, err = addEvent(ctx, q, "artifact.published", published.Repo, published.Pull, actor, data)
		if err != nil {
			return err
		}
		return answerArtifactMessages(ctx, q, actor, published.ID, eventID)
	})
	return published, eventID, err
}

func (s *Store) ImportArtifactVersion(
	ctx context.Context,
	actor Actor,
	artifact Artifact,
	version ArtifactVersion,
	files []ArtifactFile,
) (Artifact, error) {
	var imported Artifact
	err := s.inTx(ctx, func(q *queries.Queries) error {
		existing, err := getArtifact(ctx, q, artifact.ID)
		if errors.Is(err, ErrNotFound) {
			_, err = createArtifact(ctx, q, artifact)
		}
		if err != nil {
			return err
		}
		artifact.Database = existing.Database
		if err := updateArtifact(ctx, q, artifact); err != nil {
			return err
		}
		err = createArtifactVersion(ctx, q, actor, artifact.ID, version, files)
		if IsUniqueViolation(err) {
			return ErrExists
		}
		if err != nil {
			return err
		}
		imported, err = getArtifact(ctx, q, artifact.ID)
		return err
	})
	return imported, err
}

func (s *Store) EditArtifact(ctx context.Context, actor Actor, artifact Artifact) (Artifact, int64, error) {
	var edited Artifact
	var eventID int64
	artifact.UpdatedAt = now()
	err := s.inTx(ctx, func(q *queries.Queries) error {
		if err := updateArtifact(ctx, q, artifact); err != nil {
			return err
		}
		var err error
		if edited, err = getArtifact(ctx, q, artifact.ID); err != nil {
			return err
		}
		data := artifactEvent{Artifact: edited.ID, Title: edited.Title, Name: edited.Name}
		eventID, err = addEvent(ctx, q, "artifact.edited", edited.Repo, edited.Pull, actor, data)
		return err
	})
	return edited, eventID, err
}

func (s *Store) DeleteArtifact(
	ctx context.Context,
	actor Actor,
	artifact Artifact,
	version int64,
) ([]string, int64, error) {
	var hashes []string
	var eventID int64
	err := s.inTx(ctx, func(q *queries.Queries) error {
		var err error
		if hashes, err = q.ListArtifactHashes(ctx, artifact.ID); err != nil {
			return err
		}
		if version == 0 {
			err = deleted(q.DeleteArtifact(ctx, artifact.ID))
		} else {
			err = deleteArtifactVersion(ctx, q, artifact.ID, version)
		}
		if err != nil {
			return err
		}
		data := artifactEvent{Artifact: artifact.ID, Title: artifact.Title, Name: artifact.Name, Version: version}
		eventID, err = addEvent(ctx, q, "artifact.deleted", artifact.Repo, artifact.Pull, actor, data)
		return err
	})
	return hashes, eventID, err
}

func deleteArtifactVersion(ctx context.Context, q *queries.Queries, id string, number int64) error {
	params := queries.DeleteArtifactVersionParams{ArtifactID: id, Number: number}
	if err := deleted(q.DeleteArtifactVersion(ctx, params)); err != nil {
		return err
	}
	left, err := q.ListArtifactVersions(ctx, id)
	if err == nil && len(left) == 0 {
		return InvalidError("an artifact keeps at least one version; delete the artifact instead")
	}
	return err
}

func (s *Store) RepoArtifactHashes(ctx context.Context, repo string) ([]string, error) {
	return s.queries.ListRepoArtifactHashes(ctx, sql.NullString{String: repo, Valid: true})
}

func (s *Store) ArtifactHashUsed(ctx context.Context, hash string) (bool, error) {
	count, err := s.queries.CountArtifactFiles(ctx, hash)
	return count > 0, err
}

func (s *Store) ServedArtifactVersion(ctx context.Context, id string) (ArtifactVersion, error) {
	row, err := s.queries.GetServedArtifactVersion(ctx, id)
	if err != nil {
		return ArtifactVersion{}, notFound(err)
	}
	return artifactVersionFromRow(row), nil
}

func (s *Store) ArtifactFile(ctx context.Context, version, path string) (ArtifactFile, error) {
	row, err := s.queries.GetArtifactFile(ctx, queries.GetArtifactFileParams{VersionID: version, Path: path})
	if err != nil {
		return ArtifactFile{}, notFound(err)
	}
	return ArtifactFile{Path: row.Path, Size: row.Size, SHA256: row.Sha256}, nil
}
