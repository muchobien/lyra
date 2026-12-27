package server

import (
	"net/http"

	"github.com/muchobien/lyra/internal/store"
)

type challengeTaskInput struct {
	RepoPath
	Body store.StartTerms
}

type createTaskInput struct {
	RepoPath
	Body signedRequest
}

func (s *Server) handleChallengeTask(r *http.Request, input *challengeTaskInput) (*body[passkeyOptions], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	terms := input.Body
	if err := checkText(&terms.Title, &terms.Body); err != nil {
		return nil, err
	}
	if err := s.store.CheckTask(r.Context(), repo.Name, terms); err != nil {
		return nil, invalidAsConflict(err)
	}
	return s.challenge(r, ceremony{purpose: "task " + repo.Name, terms: terms})
}

func (s *Server) handleCreateTask(r *http.Request, input *createTaskInput) (*body[itemWrite], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	signed, err := s.verifyPasskey(r, input.Body.Credential, "task "+repo.Name)
	if err != nil {
		return nil, err
	}
	return claimReply(s.store.CreateTask(r.Context(), repo.Name, identityFrom(r).actor, signed.terms))
}
