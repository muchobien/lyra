package server

import (
	"cmp"
	"context"
	"log/slog"
	"net/http"
	"strconv"
	"strings"

	"golang.org/x/crypto/ssh"

	"github.com/muchobien/lyra/internal/store"
)

type githubUser struct {
	ID    int64  `json:"id"`
	Login string `json:"login"`
	Name  string `json:"name"`
}

type githubEmail struct {
	Email    string `json:"email"`
	Verified bool   `json:"verified"`
}

type githubSigningKey struct {
	ID  int64  `json:"id"`
	Key string `json:"key"`
}

func (s *Server) refreshSigner(ctx context.Context, upstream store.Upstream, email string) (store.Upstream, error) {
	token, err := s.openSecret(upstream.Token)
	if err != nil {
		return upstream, err
	}
	var user githubUser
	if err := s.github(ctx, token, http.MethodGet, "/user", nil, &user); err != nil {
		slog.Warn("promoted commits will be signed by Lyra: the upstream token can't read its GitHub user",
			"repo", upstream.Repo, "err", err)
		upstream.Signer = store.Signer{}
		return upstream, s.store.SetUpstreamSigner(ctx, upstream.Repo, upstream.Signer)
	}
	previous := upstream.Signer
	signer := previous
	if signer.Login != user.Login {
		if signer, err = s.knownSigner(ctx, user.Login); err != nil {
			return upstream, err
		}
	}
	signer.Login, signer.Name = user.Login, cmp.Or(user.Name, user.Login)
	noreply := strconv.FormatInt(user.ID, 10) + "+" + user.Login + "@users.noreply.github.com"
	if email != "" && email != noreply && email != signer.Email {
		if err := s.verifiedGitHubEmail(ctx, token, user.Login, email); err != nil {
			return upstream, err
		}
	}
	signer.Email = cmp.Or(email, signer.Email, noreply)
	publicKey := strings.TrimSpace(string(ssh.MarshalAuthorizedKey(s.signer.PublicKey())))
	if signer.PublicKey != publicKey {
		signer.PublicKey, signer.GitHubKey = publicKey, 0
	}
	if signer.GitHubKey == 0 {
		signer.GitHubKey = s.addGitHubSigningKey(ctx, token, publicKey)
	}
	if previous.Login == user.Login && previous.PublicKey != publicKey && previous.GitHubKey != 0 &&
		signer.GitHubKey != 0 {
		s.deleteGitHubSigningKey(ctx, token, upstream.Repo, previous.GitHubKey)
	}
	upstream.Signer = signer
	return upstream, s.store.SetUpstreamSigner(ctx, upstream.Repo, signer)
}

func (s *Server) knownSigner(ctx context.Context, login string) (store.Signer, error) {
	upstreams, err := s.store.Upstreams(ctx)
	if err != nil {
		return store.Signer{}, err
	}
	for _, other := range upstreams {
		if other.Signer.Login == login {
			return other.Signer, nil
		}
	}
	return store.Signer{}, nil
}

func (s *Server) verifiedGitHubEmail(ctx context.Context, token []byte, login, email string) error {
	var emails []githubEmail
	if err := s.github(ctx, token, http.MethodGet, "/user/emails?per_page=100", nil, &emails); err != nil {
		return badRequest("can't check " + email + " against " + login + "'s GitHub emails; " +
			"grant the token Email addresses: read (user:email on a classic token): " + err.Error())
	}
	for _, candidate := range emails {
		if strings.EqualFold(candidate.Email, email) && candidate.Verified {
			return nil
		}
	}
	return badRequest(email + " isn't a verified email of " + login + " on GitHub")
}

func (s *Server) addGitHubSigningKey(ctx context.Context, token []byte, publicKey string) int64 {
	var added githubSigningKey
	payload := map[string]string{"title": "Lyra promotions", "key": publicKey}
	addErr := s.github(ctx, token, http.MethodPost, "/user/ssh_signing_keys", payload, &added)
	if addErr == nil {
		return added.ID
	}
	var keys []githubSigningKey
	if err := s.github(ctx, token, http.MethodGet, "/user/ssh_signing_keys?per_page=100", nil, &keys); err == nil {
		for _, key := range keys {
			if strings.TrimSpace(key.Key) == publicKey {
				return key.ID
			}
		}
	}
	slog.Warn("couldn't add the promotion signing key on GitHub; add it as a signing key there", "err", addErr)
	return 0
}

func (s *Server) removeGitHubSigningKey(ctx context.Context, upstream store.Upstream) {
	if upstream.Signer.GitHubKey == 0 {
		return
	}
	upstreams, err := s.store.Upstreams(ctx)
	if err != nil {
		slog.Warn("couldn't check whether other upstreams use the promotion signing key", "err", err)
		return
	}
	for _, other := range upstreams {
		if other.Signer.GitHubKey == upstream.Signer.GitHubKey {
			return
		}
	}
	token, err := s.openSecret(upstream.Token)
	if err != nil {
		slog.Warn("couldn't remove the promotion signing key from GitHub", "repo", upstream.Repo, "err", err)
		return
	}
	s.deleteGitHubSigningKey(ctx, token, upstream.Repo, upstream.Signer.GitHubKey)
}

func (s *Server) deleteGitHubSigningKey(ctx context.Context, token []byte, repo string, id int64) {
	path := "/user/ssh_signing_keys/" + strconv.FormatInt(id, 10)
	if err := s.github(ctx, token, http.MethodDelete, path, nil, nil); err != nil {
		slog.Warn("couldn't remove the promotion signing key from GitHub", "repo", repo, "err", err)
	}
}
