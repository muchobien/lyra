package e2e

import (
	"net"
	"net/http/cgi"
	"net/http/httptest"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

type syncResult struct {
	DefaultBranch string `json:"default_branch"`
	Refs          []struct {
		Ref string `json:"ref"`
		New string `json:"new"`
	} `json:"refs"`
}

func (result syncResult) moved() string {
	refs := []string{}
	for _, update := range result.Refs {
		refs = append(refs, strings.TrimPrefix(update.Ref, "refs/"))
	}
	return strings.Join(refs, ",")
}

func startServerWithGitHub(test *testing.T, root string) (server, string) {
	test.Helper()
	gitPath, err := exec.LookPath("git")
	if err != nil {
		test.Fatal(err)
	}
	hub := httptest.NewServer(&cgi.Handler{
		Path: gitPath,
		Args: []string{"http-backend"},
		Env: []string{
			"GIT_PROJECT_ROOT=" + root,
			"GIT_HTTP_EXPORT_ALL=1",
			"GIT_CONFIG_NOSYSTEM=1",
			"GIT_CONFIG_GLOBAL=/dev/null",
		},
	})
	test.Cleanup(hub.Close)
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		test.Fatal(err)
	}
	address := listener.Addr().String()
	listener.Close()
	data := filepath.Join(test.TempDir(), "data")
	return startServerAt(test, address, data, "127.0.0.1", "--github-url", hub.URL), hub.URL
}

func TestUpstreamMirror(test *testing.T) {
	root := test.TempDir()
	github := filepath.Join(root, "actions", "checkout.git")
	mustGit(test, "", "init", "-q", "--bare", "-b", "trunk", github)
	srv, hubURL := startServerWithGitHub(test, root)
	token := adminToken(test, srv)
	team := newSource(test)
	mustGit(test, team, "checkout", "-q", "-b", "trunk")
	commitFile(test, team, "action.yml", "name: one\n", "one")
	mustGit(test, team, "tag", "-a", "v1", "-m", "v1")
	mustGit(test, team, "tag", "-a", "v1.0", "-m", "v1.0")
	mustGit(test, team, "push", "-q", github, "trunk", "trunk:dev", "v1", "v1.0")
	if result := runLyra(test, srv, token, "owner", "create", "actions"); result.code != 0 {
		test.Fatalf("owner create: %+v", result)
	}

	failed := runLyra(test, srv, token, "repo", "create", "actions/missing", "--upstream", hubURL+"/actions/missing")
	if failed.code != 1 || !strings.Contains(failed.stderr, "wasn't created") {
		test.Errorf("mirror of a missing repository: %+v", failed)
	}
	if result := runLyra(test, srv, token, "repo", "view", "actions/missing"); result.code != 1 {
		test.Errorf("repository exists after a failed import: %+v", result)
	}
	other := runLyra(test, srv, token, "repo", "create", "actions/other", "--upstream", "https://gitlab.com/actions/other")
	if other.code != 1 || !strings.Contains(other.stderr, "the upstream must be "+hubURL) {
		test.Errorf("mirror of another host: %+v", other)
	}

	lyraJSON(test, srv, token, &struct{}{}, "repo", "create", "actions/checkout", "--upstream", hubURL+"/actions/checkout", "--interval", "24h")
	auth := "http.extraHeader=Authorization: Bearer " + token
	remote := srv.url + "/actions/checkout.git"
	refs := func(dir, url string) string {
		test.Helper()
		return mustGit(test, dir, "-c", auth, "ls-remote", "--symref", url, "HEAD", "refs/heads/trunk", "refs/tags/*")
	}
	if got, want := refs(team, remote), refs(team, github); got != want {
		test.Errorf("mirrored refs:\n%s\nwant:\n%s", got, want)
	}
	if got := mustGit(test, team, "-c", auth, "ls-remote", remote, "refs/heads/dev"); got != "" {
		test.Errorf("sync copied another branch: %s", got)
	}

	mustGit(test, team, "commit", "-q", "--amend", "-m", "rewritten")
	mustGit(test, team, "tag", "-f", "-a", "v1", "-m", "v1 moved")
	mustGit(test, team, "tag", "-a", "v1.1", "-m", "v1.1")
	mustGit(test, team, "push", "-q", "--force", github, "trunk", "v1", "v1.1", ":v1.0")
	var synced syncResult
	lyraJSON(test, srv, token, &synced, "upstream", "sync", "-R", "actions/checkout")
	if synced.DefaultBranch != "trunk" || synced.moved() != "heads/trunk,tags/v1,tags/v1.1" {
		test.Errorf("second sync = %+v", synced)
	}
	if got := mustGit(test, team, "-c", auth, "ls-remote", remote, "refs/tags/v1.0"); got == "" {
		test.Error("sync removed a tag deleted on GitHub")
	}
	lyraJSON(test, srv, token, &synced, "upstream", "sync", "-R", "actions/checkout")
	if synced.moved() != "" {
		test.Errorf("sync without changes = %+v", synced)
	}

	commitFile(test, team, "own.txt", "own\n", "own")
	for _, ref := range []string{"trunk:trunk", "trunk:agent", "v1:refs/tags/v2"} {
		if output, err := gitCommand(team, nil, "-c", auth, "push", remote, ref); err == nil || !strings.Contains(output, "refuses pushes") {
			test.Errorf("push %s to a mirror: %v\n%s", ref, err, output)
		}
	}
	lyraJSON(test, srv, token, &struct{}{}, "upstream", "delete", "-R", "actions/checkout", "--yes")
	mustGit(test, team, "-c", auth, "push", "-q", remote, "trunk:agent")
}

func TestUpstreamExistingRepository(test *testing.T) {
	root := test.TempDir()
	github := filepath.Join(root, "acme", "setup.git")
	mustGit(test, "", "init", "-q", "--bare", "-b", "main", github)
	srv, hubURL := startServerWithGitHub(test, root)
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/setup")
	auth := "http.extraHeader=Authorization: Bearer " + token
	remote := srv.url + "/acme/setup.git"
	team := newSource(test)
	commitFile(test, team, "action.yml", "name: one\n", "one")
	mustGit(test, team, "tag", "-a", "v1", "-m", "v1")
	mustGit(test, team, "push", "-q", github, "main", "v1")
	mustGit(test, team, "checkout", "-q", "-b", "own")
	commitFile(test, team, "own.txt", "own\n", "own")
	mustGit(test, team, "-c", auth, "push", "-q", remote, "own:main")
	commitFile(test, team, "change.txt", "change\n", "change")
	mustGit(test, team, "-c", auth, "push", "-q", remote, "own:change")
	lyraJSON(test, srv, token, &struct{}{}, "pr", "create", "-R", "acme/setup", "--head", "change", "--base", "main", "--title", "Change")

	lyraJSON(test, srv, token, &struct{}{}, "upstream", "set", "-R", "acme/setup", hubURL+"/acme/setup")
	before := mustGit(test, team, "-c", auth, "ls-remote", remote)
	if result := runLyra(test, srv, token, "upstream", "sync", "-R", "acme/setup"); result.code != 1 || !strings.Contains(result.stderr, "may have commits GitHub doesn't") {
		test.Errorf("first sync over Lyra's own commits: %+v", result)
	}
	if after := mustGit(test, team, "-c", auth, "ls-remote", remote); after != before {
		test.Errorf("refused sync moved refs:\n%s\nbefore:\n%s", after, before)
	}
	var view struct {
		SyncError string `json:"sync_error"`
	}
	lyraJSON(test, srv, token, &view, "upstream", "view", "-R", "acme/setup")
	if view.SyncError == "" {
		test.Error("a refused sync left no sync_error")
	}
	if result := runLyra(test, srv, token, "pr", "merge", "-R", "acme/setup", "1", "--squash"); result.code != 1 || !strings.Contains(result.stderr, "refuses merges") {
		test.Errorf("merge into a mirror: %+v", result)
	}

	lyraJSON(test, srv, token, &struct{}{}, "upstream", "delete", "-R", "acme/setup", "--yes")
	mustGit(test, team, "checkout", "-q", "main")
	mustGit(test, team, "-c", auth, "push", "-q", "--force", remote, "main", "v1")
	commitFile(test, team, "action.yml", "name: two\n", "two")
	mustGit(test, team, "tag", "-f", "-a", "v1", "-m", "v1 moved")
	mustGit(test, team, "push", "-q", "--force", github, "main", "v1")
	lyraJSON(test, srv, token, &struct{}{}, "upstream", "set", "-R", "acme/setup", hubURL+"/acme/setup")
	var synced syncResult
	lyraJSON(test, srv, token, &synced, "upstream", "sync", "-R", "acme/setup")
	if synced.moved() != "heads/main,tags/v1" {
		test.Errorf("sync of an outdated copy = %+v", synced)
	}
}
