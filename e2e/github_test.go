package e2e

import (
	"encoding/json"
	"maps"
	"net"
	"net/http"
	"net/http/cgi"
	"net/http/httptest"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"sync"
	"testing"
)

const githubToken = "ghs_e2e_token"

type fakeGitHub struct {
	url           string
	root          string
	mutex         sync.Mutex
	pulls         map[string][]*fakePull
	keys          map[int64]string
	uploads       []string
	nextKey       int64
	keysForbidden bool
}

const (
	githubLogin = "octo"
	githubName  = "Octo Cat"
	githubEmail = "42+octo@users.noreply.github.com"
)

type fakePull struct {
	Number    int64    `json:"number"`
	HTMLURL   string   `json:"html_url"`
	State     string   `json:"state"`
	Merged    bool     `json:"merged"`
	MergeSHA  string   `json:"merge_commit_sha"`
	Title     string   `json:"title"`
	Body      string   `json:"body"`
	Draft     bool     `json:"draft"`
	Labels    []string `json:"-"`
	Assignees []string `json:"-"`
	Reviewers []string `json:"-"`
	Head      struct {
		Ref string `json:"ref"`
	} `json:"head"`
	Base struct {
		Ref string `json:"ref"`
	} `json:"base"`
}

func startGitHub(test *testing.T) *fakeGitHub {
	test.Helper()
	gitPath, err := exec.LookPath("git")
	if err != nil {
		test.Fatal(err)
	}
	hub := &fakeGitHub{root: test.TempDir(), pulls: map[string][]*fakePull{}, keys: map[int64]string{}}
	backend := &cgi.Handler{
		Path: gitPath,
		Args: []string{"http-backend"},
		Env: []string{
			"GIT_PROJECT_ROOT=" + hub.root,
			"GIT_HTTP_EXPORT_ALL=1",
			"GIT_CONFIG_NOSYSTEM=1",
			"GIT_CONFIG_GLOBAL=/dev/null",
			"GIT_CONFIG_COUNT=1",
			"GIT_CONFIG_KEY_0=http.receivepack",
			"GIT_CONFIG_VALUE_0=true",
		},
	}
	mux := http.NewServeMux()
	mux.HandleFunc("/api/repos/{owner}/{repo}/pulls", hub.handlePulls)
	mux.HandleFunc("/api/repos/{owner}/{repo}/pulls/{number}", hub.handlePull)
	mux.HandleFunc("POST /api/repos/{owner}/{repo}/issues/{number}/labels", hub.handlePullDetails)
	mux.HandleFunc("POST /api/repos/{owner}/{repo}/issues/{number}/assignees", hub.handlePullDetails)
	mux.HandleFunc("POST /api/repos/{owner}/{repo}/pulls/{number}/requested_reviewers", hub.handlePullDetails)
	mux.HandleFunc("GET /api/repos/{owner}/{repo}", func(w http.ResponseWriter, r *http.Request) {
		if hub.authorized(w, r) {
			writeJSON(w, http.StatusOK, map[string]any{"id": 7})
		}
	})
	mux.HandleFunc("POST /api/uploads/user-attachments/assets", func(w http.ResponseWriter, r *http.Request) {
		if !hub.authorized(w, r) {
			return
		}
		if r.URL.Query().Get("repository_id") != "7" || r.Header.Get("Content-Type") != "application/octet-stream" {
			http.Error(w, `{"message":"Invalid request"}`, http.StatusUnprocessableEntity)
			return
		}
		hub.mutex.Lock()
		defer hub.mutex.Unlock()
		hub.uploads = append(hub.uploads, r.URL.Query().Get("name"))
		writeJSON(w, http.StatusCreated, map[string]any{
			"url": hub.url + "/user-attachments/assets/" + strconv.Itoa(len(hub.uploads)),
		})
	})
	mux.HandleFunc("GET /api/user", func(w http.ResponseWriter, r *http.Request) {
		if hub.authorized(w, r) {
			writeJSON(w, http.StatusOK, map[string]any{"id": 42, "login": githubLogin, "name": githubName})
		}
	})
	mux.HandleFunc("GET /api/user/emails", func(w http.ResponseWriter, r *http.Request) {
		if hub.authorized(w, r) {
			writeJSON(w, http.StatusOK, []map[string]any{
				{"email": "octo@example.com", "verified": true},
				{"email": "old@example.com", "verified": false},
			})
		}
	})
	mux.HandleFunc("/api/user/ssh_signing_keys", hub.handleSigningKeys)
	mux.HandleFunc("DELETE /api/user/ssh_signing_keys/{id}", hub.handleDeleteSigningKey)
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		user, password, ok := r.BasicAuth()
		if !ok || user != "x-access-token" || password != githubToken {
			w.Header().Set("WWW-Authenticate", `Basic realm="github"`)
			http.Error(w, "bad credentials", http.StatusUnauthorized)
			return
		}
		backend.ServeHTTP(w, r)
	})
	server := httptest.NewServer(mux)
	test.Cleanup(server.Close)
	hub.url = server.URL
	return hub
}

func (hub *fakeGitHub) createRepo(test *testing.T, name string) string {
	test.Helper()
	dir := filepath.Join(hub.root, name+".git")
	mustGit(test, "", "init", "-q", "--bare", "-b", "main", dir)
	return dir
}

func startServerWithGitHub(test *testing.T, hub *fakeGitHub) server {
	test.Helper()
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		test.Fatal(err)
	}
	address := listener.Addr().String()
	listener.Close()
	data := filepath.Join(test.TempDir(), "data")
	return startServerAt(test, address, data, "127.0.0.1", "--github-url", hub.url, "--github-api-url", hub.url+"/api")
}

func (hub *fakeGitHub) authorized(w http.ResponseWriter, r *http.Request) bool {
	if r.Header.Get("Authorization") != "Bearer "+githubToken {
		http.Error(w, `{"message":"Bad credentials"}`, http.StatusUnauthorized)
		return false
	}
	return true
}

func (hub *fakeGitHub) branchExists(slug, branch string) bool {
	dir := filepath.Join(hub.root, slug+".git")
	return exec.Command("git", "--git-dir", dir, "rev-parse", "--verify", "--quiet", "refs/heads/"+branch).Run() == nil
}

func (hub *fakeGitHub) handlePulls(w http.ResponseWriter, r *http.Request) {
	if !hub.authorized(w, r) {
		return
	}
	slug := r.PathValue("owner") + "/" + r.PathValue("repo")
	hub.mutex.Lock()
	defer hub.mutex.Unlock()
	if r.Method == http.MethodGet {
		found := []*fakePull{}
		for _, pull := range hub.pulls[slug] {
			head := r.PathValue("owner") + ":" + pull.Head.Ref
			if pull.State == r.URL.Query().Get("state") && head == r.URL.Query().Get("head") {
				found = append(found, pull)
			}
		}
		writeJSON(w, http.StatusOK, found)
		return
	}
	var request struct {
		Title string `json:"title"`
		Body  string `json:"body"`
		Head  string `json:"head"`
		Base  string `json:"base"`
		Draft bool   `json:"draft"`
	}
	if err := json.NewDecoder(r.Body).Decode(&request); err != nil || request.Title == "" {
		http.Error(w, `{"message":"Invalid request"}`, http.StatusUnprocessableEntity)
		return
	}
	if !hub.branchExists(slug, request.Head) || !hub.branchExists(slug, request.Base) {
		http.Error(w, `{"message":"Validation Failed","errors":[{"message":"no such branch"}]}`, http.StatusUnprocessableEntity)
		return
	}
	pull := &fakePull{Number: int64(len(hub.pulls[slug]) + 1), State: "open", Title: request.Title,
		Body: request.Body, Draft: request.Draft}
	pull.HTMLURL = hub.url + "/" + slug + "/pull/" + strconv.FormatInt(pull.Number, 10)
	pull.Head.Ref, pull.Base.Ref = request.Head, request.Base
	hub.pulls[slug] = append(hub.pulls[slug], pull)
	writeJSON(w, http.StatusCreated, pull)
}

func (hub *fakeGitHub) handlePull(w http.ResponseWriter, r *http.Request) {
	if !hub.authorized(w, r) {
		return
	}
	pull := hub.pull(r.PathValue("owner")+"/"+r.PathValue("repo"), r.PathValue("number"))
	if pull == nil {
		http.Error(w, `{"message":"Not Found"}`, http.StatusNotFound)
		return
	}
	hub.mutex.Lock()
	defer hub.mutex.Unlock()
	if r.Method == http.MethodPatch {
		var request struct {
			Title string `json:"title"`
			Body  string `json:"body"`
			Base  string `json:"base"`
		}
		if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
			http.Error(w, `{"message":"Invalid request"}`, http.StatusUnprocessableEntity)
			return
		}
		pull.Title, pull.Body, pull.Base.Ref = request.Title, request.Body, request.Base
	}
	writeJSON(w, http.StatusOK, pull)
}

func (hub *fakeGitHub) handlePullDetails(w http.ResponseWriter, r *http.Request) {
	if !hub.authorized(w, r) {
		return
	}
	pull := hub.pull(r.PathValue("owner")+"/"+r.PathValue("repo"), r.PathValue("number"))
	var request struct {
		Labels    []string `json:"labels"`
		Assignees []string `json:"assignees"`
		Reviewers []string `json:"reviewers"`
	}
	if pull == nil || json.NewDecoder(r.Body).Decode(&request) != nil {
		http.Error(w, `{"message":"Not Found"}`, http.StatusNotFound)
		return
	}
	hub.mutex.Lock()
	defer hub.mutex.Unlock()
	pull.Labels = append(pull.Labels, request.Labels...)
	pull.Assignees = append(pull.Assignees, request.Assignees...)
	pull.Reviewers = append(pull.Reviewers, request.Reviewers...)
	writeJSON(w, http.StatusCreated, pull)
}

func (hub *fakeGitHub) handleSigningKeys(w http.ResponseWriter, r *http.Request) {
	if !hub.authorized(w, r) {
		return
	}
	hub.mutex.Lock()
	defer hub.mutex.Unlock()
	if r.Method == http.MethodGet {
		keys := []map[string]any{}
		for id, key := range hub.keys {
			keys = append(keys, map[string]any{"id": id, "key": key})
		}
		writeJSON(w, http.StatusOK, keys)
		return
	}
	if hub.keysForbidden {
		http.Error(w, `{"message":"Resource not accessible by personal access token"}`, http.StatusForbidden)
		return
	}
	var request struct {
		Key string `json:"key"`
	}
	if err := json.NewDecoder(r.Body).Decode(&request); err != nil || request.Key == "" {
		http.Error(w, `{"message":"Invalid request"}`, http.StatusUnprocessableEntity)
		return
	}
	if slices.Contains(slices.Collect(maps.Values(hub.keys)), request.Key) {
		http.Error(w, `{"message":"Validation Failed","errors":[{"message":"key is already in use"}]}`,
			http.StatusUnprocessableEntity)
		return
	}
	hub.nextKey++
	hub.keys[hub.nextKey] = request.Key
	writeJSON(w, http.StatusCreated, map[string]any{"id": hub.nextKey, "key": request.Key})
}

func (hub *fakeGitHub) handleDeleteSigningKey(w http.ResponseWriter, r *http.Request) {
	if !hub.authorized(w, r) {
		return
	}
	id, _ := strconv.ParseInt(r.PathValue("id"), 10, 64)
	hub.mutex.Lock()
	defer hub.mutex.Unlock()
	if _, found := hub.keys[id]; !found {
		http.Error(w, `{"message":"Not Found"}`, http.StatusNotFound)
		return
	}
	delete(hub.keys, id)
	w.WriteHeader(http.StatusNoContent)
}

func (hub *fakeGitHub) allowedSigners() string {
	hub.mutex.Lock()
	defer hub.mutex.Unlock()
	lines := ""
	for _, key := range hub.keys {
		lines += githubEmail + " namespaces=\"git\" " + key + "\n"
	}
	return lines
}

func (hub *fakeGitHub) pull(slug, number string) *fakePull {
	hub.mutex.Lock()
	defer hub.mutex.Unlock()
	for _, pull := range hub.pulls[slug] {
		if strconv.FormatInt(pull.Number, 10) == number {
			return pull
		}
	}
	return nil
}

func (hub *fakeGitHub) merge(test *testing.T, slug, number string) string {
	test.Helper()
	pull := hub.pull(slug, number)
	dir := filepath.Join(hub.root, slug+".git")
	sha := mustGit(test, "", "--git-dir", dir, "rev-parse", "refs/heads/"+pull.Head.Ref)
	mustGit(test, "", "--git-dir", dir, "update-ref", "refs/heads/"+pull.Base.Ref, sha)
	hub.mutex.Lock()
	defer hub.mutex.Unlock()
	pull.State, pull.Merged, pull.MergeSHA = "closed", true, sha
	return sha
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}
