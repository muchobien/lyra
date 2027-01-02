package store

import (
	"context"
	"slices"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

type ArtifactComment struct {
	ID        int64     `json:"id"`
	Version   int64     `json:"version" doc:"Number of the version it is about."`
	VersionID string    `json:"version_id" doc:"Tells versions apart when a deleted one's number is used again."`
	Body      string    `json:"body"`
	Author    Actor     `json:"author"`
	CreatedAt time.Time `json:"created_at"`
}

type artifactCommentEvent struct {
	Artifact string `json:"artifact"`
	Body     string `json:"body"`
	Comment  int64  `json:"comment"`
	Title    string `json:"title"`
	Version  int64  `json:"version"`
}

func artifactCommentFromRow(row queries.ArtifactComment) ArtifactComment {
	return ArtifactComment{
		ID:        row.ID,
		Version:   row.Version,
		VersionID: row.VersionID,
		Body:      row.Body,
		Author: Actor{
			User: row.User, Via: row.Via, Agent: row.Agent, Session: row.Session, Machine: row.Machine, Chat: row.Chat,
		},
		CreatedAt: row.CreatedAt,
	}
}

func (s *Store) ArtifactComments(ctx context.Context, artifact string) ([]ArtifactComment, error) {
	rows, err := s.queries.ListArtifactComments(ctx, artifact)
	comments := []ArtifactComment{}
	for _, row := range rows {
		comments = append(comments, artifactCommentFromRow(row))
	}
	return comments, err
}

func (s *Store) AddArtifactComment(
	ctx context.Context,
	actor Actor,
	id string,
	number int64,
	text string,
) (ArtifactComment, int64, error) {
	var comment ArtifactComment
	var eventID int64
	err := s.inTx(ctx, func(q *queries.Queries) error {
		artifact, err := getArtifact(ctx, q, id)
		if err != nil {
			return err
		}
		index := 0
		if number != 0 {
			index = slices.IndexFunc(artifact.Versions, func(version ArtifactVersion) bool {
				return version.Number == number
			})
		}
		if index < 0 {
			return ErrNotFound
		}
		version := artifact.Versions[index]
		row, err := q.CreateArtifactComment(ctx, queries.CreateArtifactCommentParams{
			ArtifactID: artifact.ID,
			VersionID:  version.ID,
			Version:    version.Number,
			Body:       text,
			User:       actor.User,
			Via:        actor.Via,
			Agent:      actor.Agent,
			Session:    actor.Session,
			Machine:    actor.Machine,
			Chat:       actor.Chat,
			CreatedAt:  now(),
		})
		if err != nil {
			return err
		}
		comment = artifactCommentFromRow(row)
		eventID, err = addEvent(ctx, q, "artifact.commented", artifact.Repo, artifact.Pull, actor, artifactCommentEvent{
			Artifact: artifact.ID,
			Body:     text,
			Comment:  comment.ID,
			Title:    artifact.Title,
			Version:  version.Number,
		})
		return err
	})
	return comment, eventID, err
}
