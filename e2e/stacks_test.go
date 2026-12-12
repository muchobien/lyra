package e2e

import (
	"testing"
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
	open("cli", "schema", "schema")
	open("docs", "main", "main")

	for _, target := range []string{"1", "3", "cli"} {
		if got := stack(target); got != "1:main,2:schema,3:api,4:schema\n" {
			test.Errorf("stack view %s = %q", target, got)
		}
	}
	if got := stack("5"); got != "\n" {
		test.Errorf("stack view of an unstacked pull request = %q", got)
	}
	if got := runLyra(test, srv, token, "pr", "view", "-R", "acme/stacks", "2", "--jq", `[.stack[].number] | join(",")`).stdout; got != "1,2,3,4\n" {
		test.Errorf("pr view 2 stack = %q", got)
	}
	if got := runLyra(test, srv, token, "stack", "view", "-R", "acme/stacks", "3", "--jq", `.[2] | "\(.checks) \(.conflicts) \(.blocked)"`).stdout; got != "none [] []\n" {
		test.Errorf("stack view entry for #3 = %q", got)
	}
	lyraJSON(test, srv, token, &pullResult{}, "pr", "close", "-R", "acme/stacks", "2")
	if got := stack("1"); got != "1:main,4:schema\n" {
		test.Errorf("stack view 1 after closing #2 = %q", got)
	}
	if got := stack("3"); got != "\n" {
		test.Errorf("stack view 3 after closing its base #2 = %q", got)
	}
}
