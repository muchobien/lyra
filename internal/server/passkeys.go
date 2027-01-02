package server

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"encoding/json/jsontext"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/go-webauthn/webauthn/protocol"
	"github.com/go-webauthn/webauthn/webauthn"

	"github.com/muchobien/lyra/internal/store"
)

const (
	passkeyAdded     = "passkey.add"
	passkeyAdminOnly = "passkeys need an unrestricted admin token"
	passkeyTimeout   = 5 * time.Minute

	purposeAdd    = "add"
	purposeCreate = "create"
)

type passkeyUser struct {
	name        string
	passkeys    []store.Passkey
	credentials []webauthn.Credential
}

func (user passkeyUser) WebAuthnID() []byte {
	id := sha256.Sum256([]byte(user.name))
	return id[:]
}

func (user passkeyUser) WebAuthnName() string {
	return user.name
}

func (user passkeyUser) WebAuthnDisplayName() string {
	return user.name
}

func (user passkeyUser) WebAuthnCredentials() []webauthn.Credential {
	return user.credentials
}

type ceremony struct {
	session webauthn.SessionData
	user    string
	purpose string
	first   bool
	terms   store.StartTerms
	message store.MessageTerms
	review  store.ReviewTerms

	artifactMessage store.ArtifactMessageTerms
}

type passkeyOptions struct {
	PublicKey jsontext.Value `json:"public_key" doc:"In the form PublicKeyCredential.parse…OptionsFromJSON reads."`
}

type challengePasskeyRequest struct {
	Remove int64 `json:"remove,omitzero" minimum:"1" doc:"The passkey to remove; without it, to add one."`
}

type beginPasskeyRequest struct {
	Credential jsontext.Value `json:"credential,omitzero" doc:"The signature of an existing passkey."`
}

type addPasskeyRequest struct {
	Name       string         `json:"name"`
	Credential jsontext.Value `json:"credential" doc:"The credential the browser created, as JSON."`
}

type signedRequest struct {
	Credential jsontext.Value `json:"credential" doc:"The signature of a passkey, as the browser's JSON."`
}

type removePasskeyInput struct {
	ID   int64 `path:"id"`
	Body signedRequest
}

type challengeStartInput struct {
	ItemPath
	Body store.StartTerms
}

type startIssueInput struct {
	ItemPath
	Body signedRequest
}

type passkeyEvent struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

func (s *Server) passkeyUser(ctx context.Context, name string) (passkeyUser, error) {
	user := passkeyUser{name: name}
	var err error
	if user.passkeys, err = s.store.Passkeys(ctx, name); err != nil {
		return user, err
	}
	for _, passkey := range user.passkeys {
		var credential webauthn.Credential
		if err := json.Unmarshal([]byte(passkey.Credential), &credential); err != nil {
			return user, err
		}
		user.credentials = append(user.credentials, credential)
	}
	return user, nil
}

func relyingParty(r *http.Request) (*webauthn.WebAuthn, error) {
	origin, err := url.Parse(baseURL(r))
	if err != nil {
		return nil, badRequest("invalid host")
	}
	timeout := webauthn.TimeoutConfig{Enforce: true, Timeout: passkeyTimeout, TimeoutUVD: passkeyTimeout}
	party, err := webauthn.New(&webauthn.Config{
		RPID:          origin.Hostname(),
		RPDisplayName: "Lyra",
		RPOrigins:     []string{origin.String()},
		AuthenticatorSelection: protocol.AuthenticatorSelection{
			ResidentKey:      protocol.ResidentKeyRequirementRequired,
			UserVerification: protocol.VerificationRequired,
		},
		Timeouts: webauthn.TimeoutsConfig{Login: timeout, Registration: timeout},
	})
	if err != nil {
		return nil, badRequest("passkeys need a host name: " + err.Error())
	}
	return party, nil
}

func (s *Server) beginCeremony(started ceremony, options any) (*body[passkeyOptions], error) {
	s.ceremonies.Range(func(challenge, value any) bool {
		if value.(ceremony).session.Expires.Before(time.Now()) {
			s.ceremonies.Delete(challenge)
		}
		return true
	})
	encoded, err := json.Marshal(options)
	if err != nil {
		return nil, err
	}
	s.ceremonies.Store(started.session.Challenge, started)
	return reply(passkeyOptions{PublicKey: encoded})
}

func (s *Server) takeCeremony(challenge, user, purpose string) (ceremony, error) {
	value, found := s.ceremonies.LoadAndDelete(challenge)
	if !found {
		return ceremony{}, forbidden("this challenge expired or was already used")
	}
	started := value.(ceremony)
	if started.user != user || started.purpose != purpose {
		return ceremony{}, forbidden("this challenge was for something else")
	}
	return started, nil
}

func refusedPasskey(err error) error {
	if failure, ok := errors.AsType[*protocol.Error](err); ok {
		slog.Warn("passkey refused", "error", failure.Details, "info", failure.DevInfo)
	}
	return forbidden("the passkey wasn't accepted")
}

func (s *Server) challenge(r *http.Request, started ceremony) (*body[passkeyOptions], error) {
	user, err := s.passkeyUser(r.Context(), identityFrom(r).actor.User)
	if err != nil {
		return nil, err
	}
	if len(user.credentials) == 0 {
		return nil, conflict("add a passkey in Settings first")
	}
	party, err := relyingParty(r)
	if err != nil {
		return nil, err
	}
	options, session, err := party.BeginLogin(user, webauthn.WithUserVerification(protocol.VerificationRequired))
	if err != nil {
		return nil, err
	}
	started.session, started.user = *session, user.name
	return s.beginCeremony(started, options.Response)
}

func (s *Server) verifyPasskey(r *http.Request, credential jsontext.Value, purpose string) (ceremony, error) {
	parsed, err := protocol.ParseCredentialRequestResponseBytes(credential)
	if err != nil {
		return ceremony{}, badRequest("credential isn't a passkey signature")
	}
	user, err := s.passkeyUser(r.Context(), identityFrom(r).actor.User)
	if err != nil {
		return ceremony{}, err
	}
	started, err := s.takeCeremony(parsed.Response.CollectedClientData.Challenge, user.name, purpose)
	if err != nil {
		return ceremony{}, err
	}
	party, err := relyingParty(r)
	if err != nil {
		return ceremony{}, err
	}
	verified, err := party.ValidateLogin(user, started.session, parsed)
	if err != nil {
		return ceremony{}, refusedPasskey(err)
	}
	if verified.Authenticator.CloneWarning {
		return ceremony{}, forbidden("this passkey may have been copied; its counter went back")
	}
	encoded, err := json.Marshal(verified)
	if err != nil {
		return ceremony{}, err
	}
	for index, known := range user.credentials {
		if string(known.ID) == string(verified.ID) {
			err = s.store.UsePasskey(r.Context(), user.name, user.passkeys[index].ID, string(encoded))
		}
	}
	return started, missing(err, "passkey not found")
}

func (s *Server) handleListPasskeys(r *http.Request, _ *struct{}) (*body[[]store.Passkey], error) {
	id := identityFrom(r)
	if !id.can(scopeAdmin, "") {
		return nil, forbidden(passkeyAdminOnly)
	}
	passkeys, err := s.store.Passkeys(r.Context(), id.actor.User)
	if err != nil {
		return nil, err
	}
	return reply(passkeys)
}

func (s *Server) handleChallengePasskey(
	r *http.Request,
	input *bodyInput[challengePasskeyRequest],
) (*body[passkeyOptions], error) {
	if !identityFrom(r).can(scopeAdmin, "") {
		return nil, forbidden(passkeyAdminOnly)
	}
	purpose := purposeAdd
	if input.Body.Remove != 0 {
		purpose = fmt.Sprintf("remove %d", input.Body.Remove)
	}
	return s.challenge(r, ceremony{purpose: purpose})
}

func (s *Server) handleBeginPasskey(
	r *http.Request,
	input *bodyInput[beginPasskeyRequest],
) (*body[passkeyOptions], error) {
	id := identityFrom(r)
	if !id.can(scopeAdmin, "") {
		return nil, forbidden(passkeyAdminOnly)
	}
	user, err := s.passkeyUser(r.Context(), id.actor.User)
	if err != nil {
		return nil, err
	}
	first := len(user.credentials) == 0
	if !first {
		if len(input.Body.Credential) == 0 {
			return nil, forbidden("adding another passkey needs the signature of an existing one")
		}
		if _, err := s.verifyPasskey(r, input.Body.Credential, purposeAdd); err != nil {
			return nil, err
		}
	}
	party, err := relyingParty(r)
	if err != nil {
		return nil, err
	}
	options, session, err := party.BeginRegistration(
		user, webauthn.WithExclusions(webauthn.Credentials(user.credentials).CredentialDescriptors()),
	)
	if err != nil {
		return nil, err
	}
	started := ceremony{session: *session, user: user.name, purpose: purposeCreate, first: first}
	return s.beginCeremony(started, options.Response)
}

func (s *Server) handleAddPasskey(
	r *http.Request,
	input *bodyInput[addPasskeyRequest],
) (*body[store.Passkey], error) {
	ctx := r.Context()
	id := identityFrom(r)
	if !id.can(scopeAdmin, "") {
		return nil, forbidden(passkeyAdminOnly)
	}
	if strings.TrimSpace(input.Body.Name) == "" {
		return nil, badRequest("name is required")
	}
	parsed, err := protocol.ParseCredentialCreationResponseBytes(input.Body.Credential)
	if err != nil {
		return nil, badRequest("credential isn't a new passkey")
	}
	started, err := s.takeCeremony(parsed.Response.CollectedClientData.Challenge, id.actor.User, purposeCreate)
	if err != nil {
		return nil, err
	}
	party, err := relyingParty(r)
	if err != nil {
		return nil, err
	}
	credential, err := party.CreateCredential(passkeyUser{name: id.actor.User}, started.session, parsed)
	if err != nil {
		return nil, refusedPasskey(err)
	}
	encoded, err := json.Marshal(credential)
	if err != nil {
		return nil, err
	}
	passkey, err := s.store.CreatePasskey(ctx, id.actor.User, input.Body.Name, string(encoded), started.first)
	if err != nil {
		return nil, invalidAsConflict(err)
	}
	added := passkeyEvent{ID: passkey.ID, Name: passkey.Name}
	if _, err := s.store.AddEvent(ctx, passkeyAdded, "", id.actor, added); err != nil {
		return nil, err
	}
	return reply(passkey)
}

func (s *Server) handleRemovePasskey(r *http.Request, input *removePasskeyInput) (*body[deletedID], error) {
	ctx := r.Context()
	id := identityFrom(r)
	if !id.can(scopeAdmin, "") {
		return nil, forbidden(passkeyAdminOnly)
	}
	if _, err := s.verifyPasskey(r, input.Body.Credential, fmt.Sprintf("remove %d", input.ID)); err != nil {
		return nil, err
	}
	if err := s.store.DeletePasskey(ctx, id.actor.User, input.ID); err != nil {
		return nil, missing(err, "passkey not found")
	}
	if _, err := s.store.AddEvent(ctx, "passkey.delete", "", id.actor, idPayload{ID: input.ID}); err != nil {
		return nil, err
	}
	return reply(deletedID{Deleted: input.ID})
}

func (s *Server) handleChallengeStart(r *http.Request, input *challengeStartInput) (*body[passkeyOptions], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	if err := s.store.CheckStart(r.Context(), repo.Name, input.Number, input.Body); err != nil {
		return nil, missing(invalidAsConflict(err), "issue not found")
	}
	purpose := fmt.Sprintf("start %s#%d", repo.Name, input.Number)
	return s.challenge(r, ceremony{purpose: purpose, terms: input.Body})
}

func (s *Server) handleStartIssue(r *http.Request, input *startIssueInput) (*body[itemWrite], error) {
	repo, err := s.lookupRepo(r, scopeWrite, input.fullName())
	if err != nil {
		return nil, err
	}
	signed, err := s.verifyPasskey(r, input.Body.Credential, fmt.Sprintf("start %s#%d", repo.Name, input.Number))
	if err != nil {
		return nil, err
	}
	return claimReply(s.store.RequestStart(
		r.Context(), repo.Name, input.Number, identityFrom(r).actor, signed.terms,
	))
}
