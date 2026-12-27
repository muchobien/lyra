package e2e

import (
	"testing"

	"github.com/muchobien/lyra/internal/store"
)

func TestChat(test *testing.T) {
	srv := startServer(test, "127.0.0.1")
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/demo")
	src := newSource(test)
	commitFile(test, src, "README.md", "# Demo\n", "First commit")
	auth := "http.extraHeader=Authorization: Bearer " + token
	mustGit(test, src, "-c", auth, "-c", "http.extraHeader=Lyra-Chat: pushing", "push", "-q", srv.url+"/acme/demo.git", "main")
	var events []store.Event
	lyraJSON(test, srv, token, &events, "event", "list", "--repo", "acme/demo", "--limit", "1")
	if events[0].Action != "push" || events[0].Actor.Chat != "pushing" {
		test.Errorf("push with the header = %+v", events[0])
	}

	in := func(env []string, args ...string) {
		test.Helper()
		env = append([]string{"LYRA_CHAT=", "ORCA_AGENT_SESSION_ID="}, env...)
		if result := startLyraWith(test, srv, token, env, args...)(); result.code != 0 {
			test.Fatalf("lyra %v: %+v", args, result)
		}
	}
	expect := func(filter, want string) {
		test.Helper()
		if result := runLyra(test, srv, token, "issue", "view", "-R", "acme/demo", "1", "--jq", filter); result.stdout != want+"\n" {
			test.Errorf("%s = %+v, want %s", filter, result, want)
		}
	}
	orca := []string{"ORCA_AGENT_SESSION_ID=orca-1"}
	in(orca, "issue", "create", "-R", "acme/demo", "--title", "From a chat")
	expect(".author.chat", "orca-1")
	in(append(orca, "LYRA_CHAT=named"), "issue", "comment", "-R", "acme/demo", "1", "--body", "Named")
	in(nil, "issue", "comment", "-R", "acme/demo", "1", "--body", "No chat")
	expect("[.comments[].author.chat]", `["named",null]`)

	in(nil, "issue", "claim", "-R", "acme/demo", "1")
	expect(".claim.holder.chat", "null")
	in(orca, "issue", "claim", "-R", "acme/demo", "1", "--renew")
	expect(".claim.holder.chat", "orca-1")
	in(nil, "issue", "claim", "-R", "acme/demo", "1", "--renew")
	expect(".claim.holder.chat", "orca-1")
}
