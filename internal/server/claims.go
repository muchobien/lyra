package server

import (
	"context"
	"log/slog"
	"net/http"
	"time"

	"github.com/muchobien/lyra/internal/store"
)

const (
	claimRunning    = "running"
	claimStale      = "stale"
	claimTTL        = 15 * time.Minute
	maxClaimNote    = 1024
	claimNoteTooBig = "note must be at most 1 KiB"
)

type claimRequest struct {
	State string `json:"state,omitzero" enum:"running,waiting" doc:"Defaults to running."`
	Note  string `json:"note,omitzero" doc:"What it is doing or waiting for; at most 1 KiB."`
	TTL   int64  `json:"ttl,omitzero" minimum:"1" maximum:"86400" doc:"Seconds until it's stale; defaults to 900."`
	Start int64  `json:"start,omitzero" minimum:"1" doc:"The start request this claim answers, which it uses up."`
}

type renewClaimRequest struct {
	State *string `json:"state,omitzero" enum:"running,waiting"`
	Note  *string `json:"note,omitzero" doc:"At most 1 KiB."`
	TTL   int64   `json:"ttl,omitzero" minimum:"1" maximum:"86400" doc:"Seconds; defaults to the claim's."`
}

type claimInput struct {
	ItemPath
	Body claimRequest
}

type renewClaimInput struct {
	ItemPath
	Body renewClaimRequest
}

type releaseClaimInput struct {
	ItemPath
	Force  bool   `query:"force" doc:"Release a claim another machine holds."`
	Reason string `query:"reason" doc:"Why the work couldn't start; at most 1 KiB."`
}

func claimReply(item store.Item, eventID int64, err error) (*body[itemWrite], error) {
	if err != nil {
		return nil, missing(invalidAsConflict(err), "issue not found")
	}
	return reply(itemWrite{Item: item, EventID: eventID})
}

func (s *Server) handleClaimIssue(r *http.Request, input *claimInput) (*body[itemWrite], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	request := input.Body
	if len(request.Note) > maxClaimNote {
		return nil, badRequest(claimNoteTooBig)
	}
	if request.State == "" {
		request.State = claimRunning
	}
	ttl := claimTTL
	if request.TTL != 0 {
		ttl = time.Duration(request.TTL) * time.Second
	}
	actor := identityFrom(r).actor
	return claimReply(s.store.ClaimIssue(
		r.Context(), repo.Name, input.Number, actor, request.State, request.Note, ttl, request.Start,
	))
}

func (s *Server) handleRenewClaim(r *http.Request, input *renewClaimInput) (*body[itemWrite], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	request := input.Body
	if request.Note != nil && len(*request.Note) > maxClaimNote {
		return nil, badRequest(claimNoteTooBig)
	}
	edit := store.ClaimEdit{
		State: request.State,
		Note:  request.Note,
		TTL:   time.Duration(request.TTL) * time.Second,
	}
	return claimReply(s.store.RenewClaim(r.Context(), repo.Name, input.Number, identityFrom(r).actor, edit))
}

func (s *Server) handleReleaseClaim(r *http.Request, input *releaseClaimInput) (*body[itemWrite], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	if len(input.Reason) > maxClaimNote {
		return nil, badRequest("reason must be at most 1 KiB")
	}
	return claimReply(s.store.ReleaseClaim(
		r.Context(), repo.Name, input.Number, identityFrom(r).actor, input.Force, input.Reason,
	))
}

func (s *Server) expireClaims(ctx context.Context) {
	if err := s.store.ExpireClaims(ctx, store.Actor{User: "lyra", Via: "claims"}); err != nil {
		slog.Error("expire claims", "error", err)
	}
}
