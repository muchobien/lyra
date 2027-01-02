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

	Message *ArtifactMessage `json:"message,omitzero" doc:"Set once it was sent to the artifact's chat."`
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
	comments := []ArtifactComment{}
	rows, err := s.queries.ListArtifactComments(ctx, artifact)
	if err != nil {
		return nil, err
	}
	messages, err := artifactMessages(ctx, s.queries, artifact)
	for _, row := range rows {
		comment := artifactCommentFromRow(row)
		comment.Message = messages[row.ID]
		comments = append(comments, comment)
	}
	return comments, err
}

func getArtifactComment(ctx context.Context, q *queries.Queries, artifact string, id int64) (ArtifactComment, error) {
	row, err := q.GetArtifactComment(ctx, queries.GetArtifactCommentParams{ArtifactID: artifact, ID: id})
	if err != nil {
		return ArtifactComment{}, notFound(err)
	}
	comment := artifactCommentFromRow(row)
	messages, err := artifactMessages(ctx, q, artifact)
	comment.Message = messages[id]
	return comment, err
}

func artifactVersion(artifact Artifact, number int64) (ArtifactVersion, error) {
	index := slices.IndexFunc(artifact.Versions, func(version ArtifactVersion) bool { return version.Number == number })
	if index < 0 {
		return ArtifactVersion{}, ErrNotFound
	}
	return artifact.Versions[index], nil
}

func addArtifactComment(
	ctx context.Context,
	q *queries.Queries,
	actor Actor,
	artifact Artifact,
	number int64,
	text string,
) (ArtifactComment, int64, error) {
	version, err := artifactVersion(artifact, number)
	if err != nil {
		return ArtifactComment{}, 0, err
	}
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
		return ArtifactComment{}, 0, err
	}
	data := artifactCommentEvent{
		Artifact: artifact.ID,
		Body:     text,
		Comment:  row.ID,
		Title:    artifact.Title,
		Version:  version.Number,
	}
	eventID, err := addEvent(ctx, q, "artifact.commented", artifact.Repo, artifact.Pull, actor, data)
	if err != nil {
		return ArtifactComment{}, 0, err
	}
	return artifactCommentFromRow(row), eventID, answerArtifactMessages(ctx, q, actor, artifact.ID, eventID)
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
		if number == 0 {
			number = artifact.Versions[0].Number
		}
		comment, eventID, err = addArtifactComment(ctx, q, actor, artifact, number, text)
		return err
	})
	return comment, eventID, err
}
