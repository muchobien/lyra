package e2e

import (
	"net"
	"net/http"
	"net/http/cgi"
	"net/http/httptest"
	"os/exec"
	"path/filepath"
	"testing"
)

const githubToken = "ghs_e2e_token"

type fakeGitHub struct {
	url  string
	root string
}

func startGitHub(test *testing.T) *fakeGitHub {
	test.Helper()
	gitPath, err := exec.LookPath("git")
	if err != nil {
		test.Fatal(err)
	}
	hub := &fakeGitHub{root: test.TempDir()}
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
