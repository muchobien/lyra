package server

import (
	"fmt"
	"net/http"

	"github.com/muchobien/lyra/internal/store"
)

type challengeMessageInput struct {
	ItemPath
	Body store.MessageTerms
}

type sendMessageInput struct {
	ItemPath
	Body signedRequest
}

type answerMessageRequest struct {
	ID     int64  `json:"id" minimum:"1"`
	Reason string `json:"reason,omitzero" doc:"Why it couldn't be sent; at most 1 KiB."`
}

type answerMessageInput struct {
	ItemPath
	Body answerMessageRequest
}

func (s *Server) handleChallengeMessage(r *http.Request, input *challengeMessageInput) (*body[passkeyOptions], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	if err := s.store.CheckMessage(r.Context(), repo.Name, input.Number, input.Body); err != nil {
		return nil, missing(invalidAsConflict(err), "issue not found")
	}
	purpose := fmt.Sprintf("message %s#%d", repo.Name, input.Number)
	return s.challenge(r, ceremony{purpose: purpose, message: input.Body})
}

func (s *Server) handleSendMessage(r *http.Request, input *sendMessageInput) (*body[itemWrite], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	signed, err := s.verifyPasskey(r, input.Body.Credential, fmt.Sprintf("message %s#%d", repo.Name, input.Number))
	if err != nil {
		return nil, err
	}
	return claimReply(s.store.RequestMessage(
		r.Context(), repo.Name, input.Number, identityFrom(r).actor, signed.message,
	))
}

func (s *Server) handleAnswerMessage(r *http.Request, input *answerMessageInput) (*body[itemWrite], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	if len(input.Body.Reason) > maxClaimNote {
		return nil, badRequest("reason must be at most 1 KiB")
	}
	return claimReply(s.store.AnswerMessage(
		r.Context(), repo.Name, input.Number, input.Body.ID, identityFrom(r).actor, input.Body.Reason,
	))
}
