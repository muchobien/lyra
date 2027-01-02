package server

import (
	"net/http"

	"github.com/muchobien/lyra/internal/store"
)

type challengeArtifactMessageInput struct {
	ArtifactPath
	Body store.ArtifactMessageTerms
}

type sendArtifactMessageInput struct {
	ArtifactPath
	Body signedRequest
}

type answerArtifactMessageInput struct {
	ArtifactPath
	Body answerMessageRequest
}

func artifactMessageReply(
	comment store.ArtifactComment,
	eventID int64,
	err error,
) (*body[artifactCommentWrite], error) {
	if err != nil {
		return nil, missing(invalidAsConflict(err), "artifact, version or comment not found")
	}
	return reply(artifactCommentWrite{ArtifactComment: comment, EventID: eventID})
}

func (s *Server) handleChallengeArtifactMessage(
	r *http.Request,
	input *challengeArtifactMessageInput,
) (*body[passkeyOptions], error) {
	artifact, err := s.lookupArtifact(r, scopeWrite, input.ID)
	if err != nil {
		return nil, err
	}
	err = s.store.CheckArtifactMessage(r.Context(), identityFrom(r).actor, artifact.ID, input.Body)
	if err != nil {
		return nil, missing(invalidAsConflict(err), "artifact, version or comment not found")
	}
	return s.challenge(r, ceremony{purpose: "artifact message " + artifact.ID, artifactMessage: input.Body})
}

func (s *Server) handleSendArtifactMessage(
	r *http.Request,
	input *sendArtifactMessageInput,
) (*body[artifactCommentWrite], error) {
	artifact, err := s.lookupArtifact(r, scopeWrite, input.ID)
	if err != nil {
		return nil, err
	}
	signed, err := s.verifyPasskey(r, input.Body.Credential, "artifact message "+artifact.ID)
	if err != nil {
		return nil, err
	}
	return artifactMessageReply(s.store.RequestArtifactMessage(
		r.Context(), identityFrom(r).actor, artifact.ID, signed.artifactMessage,
	))
}

func (s *Server) handleAnswerArtifactMessage(
	r *http.Request,
	input *answerArtifactMessageInput,
) (*body[artifactCommentWrite], error) {
	artifact, err := s.lookupArtifact(r, scopeWrite, input.ID)
	if err != nil {
		return nil, err
	}
	if len(input.Body.Reason) > maxClaimNote {
		return nil, badRequest("reason must be at most 1 KiB")
	}
	return artifactMessageReply(s.store.AnswerArtifactMessage(
		r.Context(), identityFrom(r).actor, artifact.ID, input.Body.ID, input.Body.Reason,
	))
}
