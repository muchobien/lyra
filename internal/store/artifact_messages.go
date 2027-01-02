package store

import (
	"context"
	"encoding/json/v2"
	"fmt"
	"strings"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

type ArtifactMessageTerms struct {
	Chat    string `json:"chat" minLength:"1" doc:"The chat that published the latest version."`
	Body    string `json:"body,omitzero" maxLength:"10000" doc:"Text of a new comment, in Markdown."`
	Version int64  `json:"version,omitzero" minimum:"1" doc:"Version the new comment is about; needed with body."`
	Comment int64  `json:"comment,omitzero" minimum:"1" doc:"A comment of the caller to send, instead of a new one."`
}

type ArtifactMessage struct {
	ID        int64     `json:"id"`
	Machine   string    `json:"machine"`
	Chat      string    `json:"chat"`
	State     string    `json:"state" doc:"waiting, sent, failed or expired"`
	Reason    string    `json:"reason" doc:"Why it failed."`
	CreatedAt time.Time `json:"created_at"`
	ExpiresAt time.Time `json:"expires_at"`
}

type artifactMessageEvent struct {
	Artifact string `json:"artifact"`
	Body     string `json:"body,omitzero"`
	Comment  int64  `json:"comment"`
	Machine  string `json:"machine"`
	Message  int64  `json:"message"`
	Reason   string `json:"reason,omitzero"`
	State    string `json:"state"`
	Title    string `json:"title"`
	Version  int64  `json:"version"`
}

func artifactMessages(ctx context.Context, q *queries.Queries, artifact string) (map[int64]*ArtifactMessage, error) {
	rows, err := q.ListArtifactMessages(ctx, artifact)
	messages := map[int64]*ArtifactMessage{}
	for _, row := range rows {
		message := &ArtifactMessage{
			ID:        row.ID,
			Machine:   row.Machine,
			Chat:      row.Chat,
			State:     row.State,
			Reason:    row.Reason,
			CreatedAt: row.CreatedAt,
			ExpiresAt: row.ExpiresAt,
		}
		if row.State == startWaiting && !row.ExpiresAt.After(now()) {
			message.State = "expired"
		}
		messages[row.CommentID] = message
	}
	return messages, err
}

func answerArtifactMessages(ctx context.Context, q *queries.Queries, actor Actor, artifact string, event int64) error {
	return q.SetArtifactMessageAnswer(ctx, queries.SetArtifactMessageAnswerParams{
		AnswerEvent: event, Machine: actor.Machine, Chat: actor.Chat, ArtifactID: artifact,
	})
}

func (s *Store) ArtifactSenders(ctx context.Context, event Event) ([]string, error) {
	if event.Action != "artifact.message_failed" {
		return s.queries.ListAnsweredUsers(ctx, event.ID)
	}
	var data artifactMessageEvent
	if err := json.Unmarshal(event.Data, &data); err != nil {
		return nil, err
	}
	return s.queries.ListUndeliveredUsers(ctx, data.Message)
}

func checkArtifactMessage(
	ctx context.Context,
	q *queries.Queries,
	artifact Artifact,
	actor Actor,
	terms ArtifactMessageTerms,
) error {
	publisher := artifact.Versions[0].Publisher
	if publisher.Chat == "" || publisher.Machine == "" {
		return InvalidError("no chat published the latest version of this artifact")
	}
	if publisher.Chat != terms.Chat {
		return InvalidError("another chat published the latest version of this artifact; read it again")
	}
	isNew := terms.Comment == 0
	if isNew != (strings.TrimSpace(terms.Body) != "") || isNew != (terms.Version != 0) {
		return InvalidError("send a body with its version, or the number of a comment")
	}
	if isNew {
		if _, err := artifactVersion(artifact, terms.Version); err != nil {
			return err
		}
	} else {
		comment, err := getArtifactComment(ctx, q, artifact.ID, terms.Comment)
		if err != nil {
			return err
		}
		if comment.Author.User != actor.User || comment.Author.Agent != "" || comment.Author.Chat != "" {
			return InvalidError(fmt.Sprintf("comment %d isn't one you wrote", terms.Comment))
		}
	}
	messages, err := artifactMessages(ctx, q, artifact.ID)
	for _, message := range messages {
		if message.State == startWaiting {
			return InvalidError("a comment on this artifact is still waiting for " + message.Machine)
		}
	}
	return err
}

func (s *Store) CheckArtifactMessage(ctx context.Context, actor Actor, id string, terms ArtifactMessageTerms) error {
	return s.inTx(ctx, func(q *queries.Queries) error {
		artifact, err := getArtifact(ctx, q, id)
		if err != nil {
			return err
		}
		return checkArtifactMessage(ctx, q, artifact, actor, terms)
	})
}

func (s *Store) changeArtifactMessage(
	ctx context.Context,
	actor Actor,
	id, action string,
	change func(q *queries.Queries, artifact Artifact) (int64, error),
) (ArtifactComment, int64, error) {
	var comment ArtifactComment
	var eventID int64
	err := s.inTx(ctx, func(q *queries.Queries) error {
		artifact, err := getArtifact(ctx, q, id)
		if err != nil {
			return err
		}
		commentID, err := change(q, artifact)
		if err != nil {
			return err
		}
		if comment, err = getArtifactComment(ctx, q, id, commentID); err != nil {
			return err
		}
		data := artifactMessageEvent{
			Artifact: id,
			Comment:  comment.ID,
			Machine:  comment.Message.Machine,
			Message:  comment.Message.ID,
			Reason:   comment.Message.Reason,
			State:    comment.Message.State,
			Title:    artifact.Title,
			Version:  comment.Version,
		}
		if data.State == startWaiting {
			data.Body = comment.Body
		}
		eventID, err = addEvent(ctx, q, action, artifact.Repo, artifact.Pull, actor, data)
		return err
	})
	return comment, eventID, err
}

func (s *Store) RequestArtifactMessage(
	ctx context.Context,
	actor Actor,
	id string,
	terms ArtifactMessageTerms,
) (ArtifactComment, int64, error) {
	return s.changeArtifactMessage(ctx, actor, id, "artifact.message_requested", func(
		q *queries.Queries,
		artifact Artifact,
	) (int64, error) {
		if err := checkArtifactMessage(ctx, q, artifact, actor, terms); err != nil {
			return 0, err
		}
		commentID := terms.Comment
		if commentID == 0 {
			comment, _, err := addArtifactComment(ctx, q, actor, artifact, terms.Version, terms.Body)
			if err != nil {
				return 0, err
			}
			commentID = comment.ID
		}
		at := now()
		return commentID, q.SetArtifactMessage(ctx, queries.SetArtifactMessageParams{
			CommentID: commentID,
			Machine:   artifact.Versions[0].Publisher.Machine,
			Chat:      terms.Chat,
			State:     startWaiting,
			CreatedAt: at,
			ExpiresAt: at.Add(startTTL),
		})
	})
}

func (s *Store) AnswerArtifactMessage(
	ctx context.Context,
	actor Actor,
	id string,
	messageID int64,
	reason string,
) (ArtifactComment, int64, error) {
	from, state := startWaiting, messageSent
	if reason != "" {
		from, state = messageSent, startFailed
	}
	return s.changeArtifactMessage(ctx, actor, id, "artifact.message_"+state, func(
		q *queries.Queries,
		_ Artifact,
	) (int64, error) {
		messages, err := artifactMessages(ctx, q, id)
		if err != nil {
			return 0, err
		}
		for commentID, message := range messages {
			if message.ID != messageID || message.State != from {
				continue
			}
			if message.Machine != actor.Machine {
				return 0, InvalidError(fmt.Sprintf("message %d is for %s", messageID, message.Machine))
			}
			return commentID, q.AnswerArtifactMessage(ctx, queries.AnswerArtifactMessageParams{
				State: state, Reason: reason, ID: messageID,
			})
		}
		return 0, InvalidError(fmt.Sprintf("message %d is no longer %s", messageID, from))
	})
}
