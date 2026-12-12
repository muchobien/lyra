package server

import (
	"cmp"
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/pem"
	"fmt"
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
		upstream.Signer, upstream.SigningKey = store.Signer{}, nil
		return upstream, s.store.SetUpstreamSigner(ctx, upstream.Repo, upstream.Signer, nil)
	}
	signer := upstream.Signer
	if signer.Login != user.Login || upstream.SigningKey == nil {
		private, public, err := newSigningKey("Lyra promotions for " + upstream.Repo)
		if err != nil {
			return upstream, err
		}
		if upstream.SigningKey, err = s.sealSecret(private); err != nil {
			return upstream, err
		}
		signer = store.Signer{PublicKey: public}
	}
	signer.Login, signer.Name = user.Login, cmp.Or(user.Name, user.Login)
	noreply := strconv.FormatInt(user.ID, 10) + "+" + user.Login + "@users.noreply.github.com"
	if email != "" && email != noreply && email != signer.Email {
		if err := s.verifiedGitHubEmail(ctx, token, user.Login, email); err != nil {
			return upstream, err
		}
	}
	signer.Email = cmp.Or(email, signer.Email, noreply)
	if signer.GitHubKey == 0 {
		signer.GitHubKey = s.addGitHubSigningKey(ctx, token, upstream.Repo, signer.PublicKey)
	}
	upstream.Signer = signer
	return upstream, s.store.SetUpstreamSigner(ctx, upstream.Repo, signer, upstream.SigningKey)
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

func newSigningKey(comment string) ([]byte, string, error) {
	public, private, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		return nil, "", err
	}
	block, err := ssh.MarshalPrivateKey(private, comment)
	if err != nil {
		return nil, "", err
	}
	sshPublic, err := ssh.NewPublicKey(public)
	if err != nil {
		return nil, "", err
	}
	return pem.EncodeToMemory(block), strings.TrimSpace(string(ssh.MarshalAuthorizedKey(sshPublic))), nil
}

func (s *Server) addGitHubSigningKey(ctx context.Context, token []byte, repo, publicKey string) int64 {
	var added githubSigningKey
	payload := map[string]string{"title": "Lyra promotions for " + repo, "key": publicKey}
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
	slog.Warn("couldn't add the promotion signing key on GitHub; add it as a signing key there",
		"repo", repo, "err", addErr)
	return 0
}

func (s *Server) removeGitHubSigningKey(ctx context.Context, upstream store.Upstream) {
	if upstream.Signer.GitHubKey == 0 {
		return
	}
	token, err := s.openSecret(upstream.Token)
	if err == nil {
		path := "/user/ssh_signing_keys/" + strconv.FormatInt(upstream.Signer.GitHubKey, 10)
		err = s.github(ctx, token, http.MethodDelete, path, nil, nil)
	}
	if err != nil {
		slog.Warn("couldn't remove the promotion signing key from GitHub", "repo", upstream.Repo, "err", err)
	}
}

func (s *Server) promotionSigner(upstream store.Upstream) (ssh.Signer, store.Signer, error) {
	if upstream.SigningKey == nil || upstream.Signer.Login == "" {
		return s.signer, store.Signer{}, nil
	}
	private, err := s.openSecret(upstream.SigningKey)
	if err != nil {
		return nil, store.Signer{}, err
	}
	signer, err := ssh.ParsePrivateKey(private)
	if err != nil {
		return nil, store.Signer{}, fmt.Errorf("promotion signing key for %s: %w", upstream.Repo, err)
	}
	return signer, upstream.Signer, nil
}
