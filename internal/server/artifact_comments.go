package server

import (
	"net/http"
	"strings"

	"github.com/muchobien/lyra/internal/store"
)

type artifactCommentRequest struct {
	Body    string `json:"body" maxLength:"10000" doc:"Markdown."`
	Version int64  `json:"version,omitzero" minimum:"1" doc:"Version it is about; defaults to the latest."`
}

type artifactCommentInput struct {
	ArtifactPath
	Body artifactCommentRequest
}

type artifactCommentWrite struct {
	store.ArtifactComment
	EventID int64 `json:"event_id"`
}

func (s *Server) handleListArtifactComments(
	r *http.Request,
	input *ArtifactPath,
) (*body[[]store.ArtifactComment], error) {
	artifact, err := s.lookupArtifact(r, scopeRead, input.ID)
	if err != nil {
		return nil, err
	}
	comments, err := s.store.ArtifactComments(r.Context(), artifact.ID)
	if err != nil {
		return nil, err
	}
	return reply(comments)
}

func (s *Server) handleCommentArtifact(
	r *http.Request,
	input *artifactCommentInput,
) (*body[artifactCommentWrite], error) {
	artifact, err := s.lookupArtifact(r, scopeWrite, input.ID)
	if err != nil {
		return nil, err
	}
	if strings.TrimSpace(input.Body.Body) == "" {
		return nil, badRequest("comment body is empty")
	}
	comment, eventID, err := s.store.AddArtifactComment(
		r.Context(), identityFrom(r).actor, artifact.ID, input.Body.Version, input.Body.Body,
	)
	if err != nil {
		return nil, missing(err, "artifact version not found")
	}
	return reply(artifactCommentWrite{ArtifactComment: comment, EventID: eventID})
}
