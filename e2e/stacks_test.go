package e2e

import (
	"fmt"
	"net/http"
	"strings"
	"testing"

	"github.com/muchobien/lyra/internal/store"
)

func TestStacks(test *testing.T) {
	srv := startServer(test, "127.0.0.1")
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/stacks")
	auth := "http.extraHeader=Authorization: Bearer " + token
	remote := srv.url + "/acme/stacks.git"
	src := newSource(test)
	push := func(args ...string) {
		test.Helper()
		mustGit(test, src, append([]string{"-c", auth, "push", "-q", remote}, args...)...)
	}
	open := func(head, from, base string) {
		test.Helper()
		mustGit(test, src, "switch", "-q", "-c", head, from)
		commitFile(test, src, head+".txt", head+"\n", "Add "+head)
		push(head)
		lyraJSON(test, srv, token, &pullResult{}, "pr", "create", "-R", "acme/stacks", "--head", head, "--base", base, "--title", "Stack "+head)
	}
	stack := func(args ...string) string {
		test.Helper()
		args = append([]string{"stack", "view", "-R", "acme/stacks"}, args...)
		return runLyra(test, srv, token, append(args, "--jq", `[.[] | "\(.number):\(.base)"] | join(",")`)...).stdout
	}

	commitFile(test, src, "README.md", "# Stacks\n", "First commit")
	push("main")
	open("schema", "main", "main")
	open("api", "schema", "schema")
	open("ui", "api", "api")
	open("cli", "ui", "ui")
	open("docs", "main", "main")
	mustGit(test, src, "switch", "-q", "-c", "fork", "schema")
	commitFile(test, src, "fork.txt", "fork\n", "Add fork")
	push("fork")
	if result := runLyra(test, srv, token, "pr", "create", "-R", "acme/stacks", "--head", "fork", "--base", "schema", "--title", "Fork"); result.code != 1 || !strings.Contains(result.stderr, "#2 is already stacked on #1 (schema) and stacks are linear; base it on cli") {
		test.Errorf("second pull request on schema: exit %d %s", result.code, result.stderr)
	}

	for _, target := range []string{"1", "3", "cli"} {
		if got := stack(target); got != "1:main,2:schema,3:api,4:ui\n" {
			test.Errorf("stack view %s = %q", target, got)
		}
	}
	if got := stack("5"); got != "\n" {
		test.Errorf("stack view of an unstacked pull request = %q", got)
	}
	if got := runLyra(test, srv, token, "pr", "view", "-R", "acme/stacks", "2", "--jq", `[.stack[].number] | join(",")`).stdout; got != "1,2,3,4\n" {
		test.Errorf("pr view 2 stack = %q", got)
	}
	if status, page := call(test, http.MethodGet, srv.url+"/api/repos/acme/stacks/pulls/4/view", tailnet(), ""); status != http.StatusOK || !strings.Contains(compactJSON(test, page), `"stack":[{"number":1,`) || !strings.Contains(compactJSON(test, page), `"commits":1,"files":1,`) {
		test.Errorf("pull workspace for #4: HTTP %d %s", status, page)
	}
	if status, page := call(test, http.MethodGet, srv.url+"/api/repos/acme/stacks", tailnet(), ""); status != http.StatusOK || !strings.Contains(compactJSON(test, page), `"open_issues":0,"open_pulls":5}`) {
		test.Errorf("repository counts: HTTP %d %s", status, page)
	}
	if got := runLyra(test, srv, token, "stack", "view", "-R", "acme/stacks", "3", "--jq", `.[2] | "\(.checks) \(.conflicts) \(.blocked)"`).stdout; got != "none [] []\n" {
		test.Errorf("stack view entry for #3 = %q", got)
	}
	remoteSHA := func(ref string) string {
		test.Helper()
		return strings.Fields(mustGit(test, src, "-c", auth, "ls-remote", remote, ref) + " none")[0]
	}
	mustGit(test, src, "switch", "-q", "schema")
	commitFile(test, src, "schema.txt", "schema v2\n", "Revise schema")
	push("schema")
	mainTip := remoteSHA("refs/heads/main")
	merge := func(args ...string) cliResult {
		test.Helper()
		return runLyra(test, srv, token, append([]string{"stack", "merge", "-R", "acme/stacks"}, args...)...)
	}
	if result := merge("3", "--match-head-commit", mainTip); result.code != 1 || !strings.Contains(result.stderr, "HTTP 409") {
		test.Errorf("stack merge with the wrong head: exit %d %s", result.code, result.stderr)
	}
	lyraJSON(test, srv, token, &store.Rule{}, "rule", "set", "-R", "acme/stacks", "main", "--require-approval")
	if result := merge("3"); result.code != 1 || !strings.Contains(result.stderr, "#1: branch rule main") {
		test.Errorf("stack merge without approvals: exit %d %s", result.code, result.stderr)
	}
	runLyra(test, srv, token, "rule", "delete", "-R", "acme/stacks", "main")
	if remoteSHA("refs/heads/main") != mainTip {
		test.Fatalf("a refused stack merge moved main")
	}

	var merged struct {
		Pulls   []store.Pull `json:"pulls"`
		EventID int64        `json:"event_id"`
	}
	lyraJSON(test, srv, token, &merged, "stack", "merge", "-R", "acme/stacks", "ui", "-d")
	states := []string{}
	for _, pull := range merged.Pulls {
		states = append(states, fmt.Sprintf("%d:%s", pull.Number, pull.State))
	}
	if strings.Join(states, ",") != "1:merged,2:merged,3:merged" || merged.EventID == 0 {
		test.Errorf("stack merge = %v, event %d", states, merged.EventID)
	}
	mustGit(test, src, "-c", auth, "fetch", "-q", remote, "main")
	if subjects := mustGit(test, src, "log", "--format=%s", "-3", "FETCH_HEAD"); subjects != "Stack ui (#3)\nStack api (#2)\nStack schema (#1)" {
		test.Errorf("main after the stack merge:\n%s", subjects)
	}
	if parent := mustGit(test, src, "rev-parse", "FETCH_HEAD~3"); parent != mainTip {
		test.Errorf("first stack commit's parent %s, want %s", parent, mainTip)
	}
	if tree := mustGit(test, src, "ls-tree", "--name-only", "FETCH_HEAD"); tree != "README.md\napi.txt\nschema.txt\nui.txt" {
		test.Errorf("main tree after the stack merge:\n%s", tree)
	}
	for _, branch := range []string{"schema", "api", "ui"} {
		if sha := remoteSHA("refs/heads/" + branch); sha != "none" {
			test.Errorf("%s after stack merge -d = %s", branch, sha)
		}
	}
	var cli mergeView
	lyraJSON(test, srv, token, &cli, "pr", "view", "-R", "acme/stacks", "4")
	files := runLyra(test, srv, token, "pr", "diff", "-R", "acme/stacks", "4", "--files", "--jq", `[.[].path] | join(",")`).stdout
	if cli.State != "open" || cli.Base != "main" || cli.Merge == nil || len(cli.Merge.Conflicts) != 0 || files != "cli.txt\n" {
		test.Errorf("pr #4 after the stack below it merged = %+v, files %q", cli, files)
	}
	if got := stack("4"); got != "\n" {
		test.Errorf("stack view 4 after its base merged = %q", got)
	}
	if result := merge("3"); result.code != 1 || !strings.Contains(result.stderr, "is merged") {
		test.Errorf("stack merge of a merged pull request: exit %d %s", result.code, result.stderr)
	}

	open("notes", "docs", "docs")
	lyraJSON(test, srv, token, &pullResult{}, "pr", "close", "-R", "acme/stacks", "6")
	open("guide", "docs", "docs")
	if result := runLyra(test, srv, token, "pr", "reopen", "-R", "acme/stacks", "6"); result.code != 1 || !strings.Contains(result.stderr, "#7 is already stacked on #5 (docs)") {
		test.Errorf("reopening a second pull request on docs: exit %d %s", result.code, result.stderr)
	}
	lyraJSON(test, srv, token, &pullResult{}, "pr", "close", "-R", "acme/stacks", "5")
	if got := stack("7"); got != "\n" {
		test.Errorf("stack view 7 after closing its base #5 = %q", got)
	}
}
