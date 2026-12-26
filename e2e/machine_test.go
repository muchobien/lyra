package e2e

import (
	"fmt"
	"net/http"
	"strings"
	"testing"

	"github.com/muchobien/lyra/internal/store"
)

func TestMachine(test *testing.T) {
	srv := startServer(test, "127.0.0.1")
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/demo")
	latest := func() store.Event {
		test.Helper()
		var events []store.Event
		lyraJSON(test, srv, token, &events, "event", "list", "--repo", "acme/demo", "--limit", "1")
		return events[0]
	}

	src := newSource(test)
	commitFile(test, src, "README.md", "# Demo\n", "First commit")
	auth := "http.extraHeader=Authorization: Bearer " + token
	mustGit(test, src, "-c", auth, "-c", "http.extraHeader=Lyra-Machine: laptop", "push", "-q", srv.url+"/acme/demo.git", "main")
	if pushed := latest(); pushed.Action != "push" || pushed.Actor.Machine != "laptop" {
		test.Errorf("push with the header = %+v", pushed)
	}
	commitFile(test, src, "README.md", "# Demo 2\n", "Second commit")
	mustGit(test, src, "-c", auth, "push", "-q", srv.url+"/acme/demo.git", "main")
	if pushed := latest(); pushed.Action != "push" || pushed.Actor.Machine != "" {
		test.Errorf("push without the header = %+v", pushed)
	}

	var issue issueResult
	lyraJSON(test, srv, token, &issue, "issue", "create", "-R", "acme/demo", "--title", "For this machine", "--assignee", "@machine")
	if fmt.Sprint(issue.Assignees) != "[e2e-machine]" || issue.Author.Machine != "e2e-machine" {
		test.Errorf("issue assigned to @machine = %+v", issue)
	}
	lyraJSON(test, srv, token, &issueResult{}, "issue", "create", "-R", "acme/demo", "--title", "For another one", "--assignee", "laptop")
	if listed := runLyra(test, srv, token, "issue", "list", "-R", "acme/demo", "--assignee", "@machine", "--jq", ".[].number"); listed.stdout != "1\n" {
		test.Errorf("issues assigned to @machine: %+v", listed)
	}
	var assigned store.Event
	lyraJSON(test, srv, token, &assigned, "event", "wait", "--assignee", "@machine", "--since", fmt.Sprint(issue.EventID-1), "--timeout", "5s")
	if assigned.ID != issue.EventID || assigned.Actor.Machine != "e2e-machine" {
		test.Errorf("event wait --assignee @machine = %+v", assigned)
	}
	lyraJSON(test, srv, token, &struct{}{}, "issue", "comment", "-R", "acme/demo", "1", "--body", "From here")
	var viewed issueResult
	lyraJSON(test, srv, token, &viewed, "issue", "view", "-R", "acme/demo", "1")
	if len(viewed.Comments) != 1 || viewed.Comments[0].Author.Machine != "e2e-machine" {
		test.Errorf("comment = %+v", viewed.Comments)
	}

	unnamed := []string{"LYRA_MACHINE=", "XDG_CONFIG_HOME=" + test.TempDir()}
	for _, args := range [][]string{
		{"issue", "create", "-R", "acme/demo", "--title", "Nobody", "--assignee", "@machine"},
		{"issue", "edit", "-R", "acme/demo", "1", "--remove-assignee", "@machine"},
		{"issue", "list", "-R", "acme/demo", "--assignee", "@machine"},
		{"event", "wait", "--assignee", "@machine", "--timeout", "5s"},
	} {
		if result := startLyraWith(test, srv, token, unnamed, args...)(); result.code != 1 || !strings.Contains(result.stderr, "@machine needs a machine name") {
			test.Errorf("lyra %s without a machine: %+v", strings.Join(args, " "), result)
		}
	}
	if status, _ := call(test, http.MethodGet, srv.url+"/api/repos/acme/demo/issues?assignee=@machine", bearer(token), ""); status != http.StatusBadRequest {
		test.Errorf("@machine without the header: HTTP %d, want 400", status)
	}
}
