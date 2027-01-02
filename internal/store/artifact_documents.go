package store

import (
	"context"
	"database/sql"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"maps"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

const (
	maxDocumentSize  = 256 << 10
	maxDocuments     = 5_000
	maxDocumentsSize = 20 << 20
)

var ErrRevision = errors.New("the document has another revision")

type ArtifactDocument struct {
	Collection string                    `json:"collection"`
	ID         string                    `json:"id"`
	Data       map[string]jsontext.Value `json:"data"`
	Revision   int64                     `json:"revision" doc:"Grows with each write to the artifact's database."`
	Writer     Actor                     `json:"writer" doc:"Who wrote it last."`
	CreatedAt  time.Time                 `json:"created_at"`
	UpdatedAt  time.Time                 `json:"updated_at"`
}

type ArtifactDatabase struct {
	Artifact string
	Enabled  bool
}

type ArtifactCollection struct {
	Documents int64
	Revision  int64
}

func artifactDocumentFromRow(row queries.ArtifactDocument) (ArtifactDocument, error) {
	document := ArtifactDocument{
		Collection: row.Collection,
		ID:         row.ID,
		Revision:   row.Revision,
		Writer: Actor{
			User: row.User, Via: row.Via, Agent: row.Agent, Session: row.Session, Machine: row.Machine, Chat: row.Chat,
		},
		CreatedAt: row.CreatedAt,
		UpdatedAt: row.UpdatedAt,
	}
	return document, json.Unmarshal([]byte(row.Data), &document.Data)
}

func (s *Store) ServedDatabase(ctx context.Context, label string) (ArtifactDatabase, error) {
	row, err := s.queries.GetServedArtifactDatabase(ctx, label)
	return ArtifactDatabase{Artifact: row.ID, Enabled: row.Database}, notFound(err)
}

func (s *Store) ArtifactCollections(ctx context.Context, artifact string) (map[string]ArtifactCollection, error) {
	rows, err := s.queries.ListArtifactCollections(ctx, artifact)
	collections := map[string]ArtifactCollection{}
	for _, row := range rows {
		collections[row.Collection] = ArtifactCollection{Documents: row.Documents, Revision: row.Revision}
	}
	return collections, err
}

func (s *Store) ArtifactDocuments(ctx context.Context, artifact, collection string) ([]ArtifactDocument, error) {
	rows, err := s.queries.ListArtifactDocuments(ctx, queries.ListArtifactDocumentsParams{
		ArtifactID: artifact,
		Collection: collection,
	})
	if err != nil {
		return nil, err
	}
	documents := []ArtifactDocument{}
	for _, row := range rows {
		document, err := artifactDocumentFromRow(row)
		if err != nil {
			return nil, err
		}
		documents = append(documents, document)
	}
	return documents, nil
}

func (s *Store) ArtifactDocument(ctx context.Context, artifact, collection, id string) (ArtifactDocument, error) {
	row, err := s.queries.GetArtifactDocument(ctx, queries.GetArtifactDocumentParams{
		ArtifactID: artifact,
		Collection: collection,
		ID:         id,
	})
	if err != nil {
		return ArtifactDocument{}, notFound(err)
	}
	return artifactDocumentFromRow(row)
}

func (s *Store) WriteArtifactDocument(
	ctx context.Context,
	actor Actor,
	artifact string,
	document ArtifactDocument,
	expected *int64,
	merge bool,
) (ArtifactDocument, error) {
	var written ArtifactDocument
	err := s.inTx(ctx, func(q *queries.Queries) error {
		current, err := q.GetArtifactDocument(ctx, queries.GetArtifactDocumentParams{
			ArtifactID: artifact,
			Collection: document.Collection,
			ID:         document.ID,
		})
		if err != nil && (merge || !errors.Is(err, sql.ErrNoRows)) {
			return notFound(err)
		}
		if expected != nil && *expected != current.Revision {
			return ErrRevision
		}
		data := document.Data
		if merge {
			existing, err := artifactDocumentFromRow(current)
			if err != nil {
				return err
			}
			data = existing.Data
			maps.Copy(data, document.Data)
		}
		encoded, err := json.Marshal(data, json.Deterministic(true))
		if err != nil {
			return err
		}
		if err := checkArtifactDataLimits(ctx, q, artifact, current, int64(len(encoded))); err != nil {
			return err
		}
		revision, err := q.NextArtifactDataRevision(ctx, artifact)
		if err != nil {
			return notFound(err)
		}
		row, err := q.SetArtifactDocument(ctx, queries.SetArtifactDocumentParams{
			ArtifactID: artifact,
			Collection: document.Collection,
			ID:         document.ID,
			Data:       string(encoded),
			Size:       int64(len(encoded)),
			Revision:   revision,
			User:       actor.User,
			Via:        actor.Via,
			Agent:      actor.Agent,
			Session:    actor.Session,
			Machine:    actor.Machine,
			Chat:       actor.Chat,
			Now:        now(),
		})
		if err != nil {
			return err
		}
		written, err = artifactDocumentFromRow(row)
		return err
	})
	return written, err
}

func checkArtifactDataLimits(
	ctx context.Context,
	q *queries.Queries,
	artifact string,
	current queries.ArtifactDocument,
	size int64,
) error {
	if size > maxDocumentSize {
		return InvalidError("a document holds at most 256 KiB of JSON")
	}
	usage, err := q.GetArtifactDataUsage(ctx, artifact)
	if err != nil {
		return err
	}
	if current.Revision == 0 && usage.Documents >= maxDocuments {
		return InvalidError(fmt.Sprintf("an artifact's database holds at most %d documents", maxDocuments))
	}
	if usage.Size-current.Size+size > maxDocumentsSize {
		return InvalidError("an artifact's database holds at most 20 MiB")
	}
	return nil
}

func (s *Store) DeleteArtifactDocument(ctx context.Context, artifact, collection, id string, expected *int64) error {
	return s.inTx(ctx, func(q *queries.Queries) error {
		current, err := q.GetArtifactDocument(ctx, queries.GetArtifactDocumentParams{
			ArtifactID: artifact,
			Collection: collection,
			ID:         id,
		})
		if err != nil {
			return notFound(err)
		}
		if expected != nil && *expected != current.Revision {
			return ErrRevision
		}
		return q.DeleteArtifactDocument(ctx, queries.DeleteArtifactDocumentParams{
			ArtifactID: artifact,
			Collection: collection,
			ID:         id,
		})
	})
}
