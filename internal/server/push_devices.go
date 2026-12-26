package server

import (
	"crypto/ecdh"
	"encoding/base64"
	"net/http"
	"net/url"
	"path"
	"slices"
	"strings"

	"github.com/muchobien/lyra/internal/store"
)

const pushAdminOnly = "notifications need an unrestricted admin token"

type pushKey struct {
	PublicKey string `json:"public_key" doc:"The applicationServerKey a browser subscribes with."`
}

type savePushDeviceRequest struct {
	Name     string   `json:"name"`
	Endpoint string   `json:"endpoint" doc:"The push subscription's endpoint."`
	P256dh   string   `json:"p256dh" doc:"The subscription's p256dh key, in base64url."`
	Auth     string   `json:"auth" doc:"The subscription's auth secret, in base64url."`
	Repos    []string `json:"repos" minItems:"1" doc:"owner/repo or owner/*"`
	Events   []string `json:"events" minItems:"1" enum:"assigned,stale,finished"`
}

type pushDeviceEvent struct {
	Name string `json:"name"`
}

func (s *Server) handlePushKey(r *http.Request, _ *struct{}) (*body[pushKey], error) {
	if !identityFrom(r).can(scopeAdmin, "") {
		return nil, forbidden(pushAdminOnly)
	}
	key, err := s.loadPushKey(r.Context())
	if err != nil {
		return nil, err
	}
	return reply(pushKey{PublicKey: key.public})
}

func (s *Server) handleListPushDevices(r *http.Request, _ *struct{}) (*body[[]store.PushDevice], error) {
	id := identityFrom(r)
	if !id.can(scopeAdmin, "") {
		return nil, forbidden(pushAdminOnly)
	}
	devices, err := s.store.PushDevices(r.Context())
	if err != nil {
		return nil, err
	}
	return reply(slices.DeleteFunc(devices, func(device store.PushDevice) bool { return device.User != id.actor.User }))
}

func (s *Server) allowsPushEndpoint(endpoint string) bool {
	address, err := url.Parse(endpoint)
	if err != nil || address.User != nil {
		return false
	}
	return slices.ContainsFunc(s.config.PushServices, func(pattern string) bool {
		matched, _ := path.Match(pattern, address.Scheme+"://"+address.Host)
		return matched
	})
}

func checkPushKeys(p256dh, auth string) error {
	public, err := base64.RawURLEncoding.DecodeString(strings.TrimRight(p256dh, "="))
	if err != nil {
		return badRequest("p256dh must be base64url")
	}
	if _, err := ecdh.P256().NewPublicKey(public); err != nil {
		return badRequest("p256dh must be an uncompressed P-256 public key")
	}
	secret, err := base64.RawURLEncoding.DecodeString(strings.TrimRight(auth, "="))
	if err != nil || len(secret) != 16 {
		return badRequest("auth must be 16 bytes in base64url")
	}
	return nil
}

func (s *Server) handleSavePushDevice(
	r *http.Request,
	input *bodyInput[savePushDeviceRequest],
) (*body[store.PushDevice], error) {
	ctx := r.Context()
	id := identityFrom(r)
	if !id.can(scopeAdmin, "") {
		return nil, forbidden(pushAdminOnly)
	}
	request := input.Body
	if strings.TrimSpace(request.Name) == "" {
		return nil, badRequest("name is required")
	}
	if !s.allowsPushEndpoint(request.Endpoint) {
		return nil, badRequest("endpoint isn't on a push service in --push-services")
	}
	if err := checkPushKeys(request.P256dh, request.Auth); err != nil {
		return nil, err
	}
	for _, repo := range request.Repos {
		owner, all := strings.CutSuffix(repo, "/*")
		if !validRepoName(repo) && (!all || !repoNamePattern.MatchString(owner)) {
			return nil, badRequest("repos must be owner/repo or owner/*: " + repo)
		}
	}
	device, err := s.store.SavePushDevice(ctx, store.PushDevice{
		User:     id.actor.User,
		Name:     request.Name,
		Endpoint: request.Endpoint,
		P256dh:   request.P256dh,
		Auth:     request.Auth,
		Repos:    request.Repos,
		Events:   request.Events,
	})
	if err != nil {
		return nil, err
	}
	if _, err := s.store.AddEvent(ctx, "device.save", "", id.actor, pushDeviceEvent{Name: device.Name}); err != nil {
		return nil, err
	}
	return reply(device)
}

func (s *Server) handleTestPushDevice(r *http.Request, input *idPath) (*body[store.PushDevice], error) {
	ctx := r.Context()
	id := identityFrom(r)
	if !id.can(scopeAdmin, "") {
		return nil, forbidden(pushAdminOnly)
	}
	device, err := s.store.PushDevice(ctx, id.actor.User, input.ID)
	if err != nil {
		return nil, missing(err, "device not found")
	}
	key, err := s.loadPushKey(ctx)
	if err != nil {
		return nil, err
	}
	message := notification{
		Title: "Notifications work",
		Body:  "Lyra can reach " + device.Name,
		URL:   "/settings?section=notifications",
		Tag:   "test",
	}
	if err := s.push(ctx, key, device, message); err != nil {
		return nil, statusError{status: http.StatusBadGateway, message: err.Error()}
	}
	device, err = s.store.PushDevice(ctx, id.actor.User, input.ID)
	if err != nil {
		return nil, missing(err, "device not found")
	}
	return reply(device)
}

func (s *Server) handleDeletePushDevice(r *http.Request, input *idPath) (*body[deletedID], error) {
	ctx := r.Context()
	id := identityFrom(r)
	if !id.can(scopeAdmin, "") {
		return nil, forbidden(pushAdminOnly)
	}
	if err := s.store.DeletePushDevice(ctx, id.actor.User, input.ID); err != nil {
		return nil, missing(err, "device not found")
	}
	if _, err := s.store.AddEvent(ctx, "device.delete", "", id.actor, idPayload{ID: input.ID}); err != nil {
		return nil, err
	}
	return reply(deletedID{Deleted: input.ID})
}
