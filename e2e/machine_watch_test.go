package e2e

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/muchobien/lyra/internal/store"
)

const fakeOrca = `#!/bin/sh
case "$1 $2" in
"repo add")
  if [ -e "$FAKE_ORCA/broken" ]; then
    echo '{"ok":false,"error":{"message":"Orca is broken"}}'
    exit 1
  fi
  echo '{"ok":true,"result":{}}' ;;
"worktree create")
  number=$(($(ls "$FAKE_ORCA" | grep -c '^launch-') + 1))
  printf '%s\n' "$@" > "$FAKE_ORCA/launch-$number"
  echo '{"ok":true,"result":{"launch":{"outcome":{"sessionId":"chat-'$number'"}}}}' ;;
"agent launch")
  number=$(($(ls "$FAKE_ORCA" | grep -c '^launch-') + 1))
  printf '%s\n' "$@" > "$FAKE_ORCA/launch-$number"
  echo '{"ok":true,"result":{"outcome":{"sessionId":"chat-'$number'"}}}' ;;
"agent send")
  if [ -e "$FAKE_ORCA/gone" ]; then
    echo '{"ok":false,"error":{"message":"No such chat"}}'
    exit 1
  fi
  if [ -e "$FAKE_ORCA/unknown" ]; then
    echo '{"ok":false,"error":{"code":"agent_unknown","message":"No agent"}}'
    exit 1
  fi
  number=$(($(ls "$FAKE_ORCA" | grep -c '^sent-') + 1))
  printf '%s\n' "$@" > "$FAKE_ORCA/sent-$number"
  echo '{"ok":true,"result":{"status":"accepted","receipt":{"requestId":"request-'$number'"}}}' ;;
"agent wait")
  if [ -e "$FAKE_ORCA/refuses" ]; then
    echo '{"ok":true,"result":{"status":"refused","reason":"rejected_before_turn"}}'
    exit 1
  fi
  echo '{"ok":true,"result":{"status":"timed_out","stage":"queued"}}'
  exit 2 ;;
"agent models")
  echo '{"ok":true,"result":[{"agent":"claude","models":[{"id":"opus","label":"Opus","efforts":[{"value":"high"}]},'
  echo '{"id":"haiku","label":"Haiku"}]},{"agent":"codex","error":"Signed out","models":[]}]}' ;;
"agent list") cat "$FAKE_ORCA/agents" ;;
"agent read") cat "$FAKE_ORCA/question" ;;
esac
`

type watchedMachine struct {
	test *testing.T
	srv  inboxServer
	home string
	env  []string
	logs *lockedBuffer
}

func newWatchedMachine(srv inboxServer, repo string) *watchedMachine {
	srv.test.Helper()
	home := srv.test.TempDir()
	machine := &watchedMachine{test: srv.test, srv: srv, home: home, logs: &lockedBuffer{}}
	machine.env = append(os.Environ(),
		"HOME="+home, "XDG_CONFIG_HOME=", "XDG_STATE_HOME=", "FAKE_ORCA="+filepath.Join(home, "orca"),
		"PATH="+filepath.Join(home, "bin")+":"+os.Getenv("PATH"),
		"LYRA_URL=", "LYRA_TOKEN=", "LYRA_AGENT=", "LYRA_SESSION=", "LYRA_MACHINE=", "LYRA_CHAT=", "ORCA_AGENT_SESSION_ID=",
	)
	machine.write("bin/orca", fakeOrca)
	machine.agents("working")
	for _, checkout := range []string{"me/app", "me/other"} {
		machine.write("code/"+checkout+"/.git/config", "")
	}
	config, _ := json.Marshal(map[string]any{
		"url": srv.url, "token": srv.token, "machine": "vega",
		"watch": map[string]any{"repo": repo, "checkouts": "~/code", "autostart": []string{"me/app"}},
	})
	machine.write(".config/lyra/config.json", string(config))
	return machine
}

func (machine *watchedMachine) write(name, text string) {
	machine.test.Helper()
	path := filepath.Join(machine.home, name)
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		machine.test.Fatal(err)
	}
	if err := os.WriteFile(path+".new", []byte(text), 0o700); err != nil {
		machine.test.Fatal(err)
	}
	if err := os.Rename(path+".new", path); err != nil {
		machine.test.Fatal(err)
	}
}

func (machine *watchedMachine) agents(state string) {
	machine.test.Helper()
	list := []map[string]string{}
	for number := range 9 {
		list = append(list, map[string]string{
			"orcaSessionId": fmt.Sprintf("chat-%d", number+1), "state": state,
			"lastAssistantMessage": "Now " + state + " with password=hunter2hunter2",
		})
	}
	encoded, _ := json.Marshal(map[string]any{"ok": true, "result": map[string]any{"agents": list}})
	machine.write("orca/agents", string(encoded))
}

func (machine *watchedMachine) watch() func() {
	machine.test.Helper()
	cmd := exec.Command(lyraBinary, "machine", "watch", "--interval", "1s")
	cmd.Env, cmd.Stdout, cmd.Stderr = machine.env, machine.logs, machine.logs
	if err := cmd.Start(); err != nil {
		machine.test.Fatal(err)
	}
	stopped := false
	stop := func() {
		if !stopped {
			stopped = true
			cmd.Process.Kill()
			cmd.Wait()
		}
	}
	machine.test.Cleanup(func() {
		stop()
		if machine.test.Failed() {
			machine.test.Logf("watcher log:\n%s", machine.logs.String())
		}
	})
	return stop
}

func (machine *watchedMachine) launches() []string {
	machine.test.Helper()
	return machine.calls("launch")
}

func (machine *watchedMachine) calls(kind string) []string {
	machine.test.Helper()
	files, _ := filepath.Glob(filepath.Join(machine.home, "orca", kind+"-*"))
	calls := []string{}
	for _, file := range files {
		call, err := os.ReadFile(file)
		if err != nil {
			machine.test.Fatal(err)
		}
		calls = append(calls, string(call))
	}
	return calls
}

func (machine *watchedMachine) state() (state struct {
	Version  string            `json:"version"`
	PID      int               `json:"pid"`
	Interval int               `json:"interval"`
	Checked  time.Time         `json:"checked"`
	Problem  *string           `json:"problem"`
	Chats    map[string]string `json:"chats"`
}) {
	machine.test.Helper()
	data, err := os.ReadFile(filepath.Join(machine.home, ".local/state/lyra/machine-watch.json"))
	if err == nil {
		err = json.Unmarshal(data, &state)
	}
	if err != nil && !os.IsNotExist(err) {
		machine.test.Fatal(err)
	}
	return state
}

func (srv inboxServer) task(title, body string) int64 {
	srv.test.Helper()
	return srv.succeed(srv.on("mac", "create", "--title", title, "--body", body, "--assignee", "vega")).Number
}

func (srv inboxServer) view(number int64) issueResult {
	srv.test.Helper()
	return srv.succeed(srv.on("mac", "view", fmt.Sprint(number)))
}

func (srv inboxServer) chat(path, state string) *store.Chat {
	srv.test.Helper()
	var workspace struct {
		Chat *store.Chat `json:"chat"`
	}
	eventually(srv.test, path+" shows a chat that is "+state, func() bool {
		status, body := call(srv.test, http.MethodGet, srv.url+"/api/repos/acme/"+path+"/view", bearer(srv.token), "")
		workspace.Chat = nil
		if status != http.StatusOK || json.Unmarshal(body, &workspace) != nil {
			srv.test.Fatalf("GET %s: HTTP %d, %s", path, status, body)
		}
		return workspace.Chat != nil && workspace.Chat.State == state
	})
	return workspace.Chat
}

func (srv inboxServer) pressStart(passkey *softPasskey, number int64) {
	srv.test.Helper()
	srv.pressStartWith(passkey, number, "", "", "")
}

func (srv inboxServer) pressStartWith(passkey *softPasskey, number int64, agent, model, effort string) {
	srv.test.Helper()
	issue := srv.view(number)
	asked := terms("vega", issue.Title, issue.Body)
	asked.Agent, asked.Model, asked.Effort = agent, model, effort
	challenge := srv.post(http.StatusOK, startIssuePath(number)+"/challenge", asked)
	srv.post(http.StatusCreated, startIssuePath(number), signed(passkey.sign(challenge)))
}

func TestMachineWatch(test *testing.T) {
	srv, _, _ := newInboxServer(test)
	srv.succeed(srv.on("vega", "create", "--title", "Hello from vega"))
	passkey := newSoftPasskey(test, srv.origin)
	challenge := srv.post(http.StatusOK, "/api/passkeys/options", map[string]any{})
	srv.post(http.StatusCreated, "/api/passkeys", map[string]any{"name": "phone", "credential": passkey.create(challenge)})
	vega := newWatchedMachine(srv, "acme/inbox")
	stop := vega.watch()

	other := srv.task("Not allowed", "repo: other\nDo it")
	allowed := srv.task("Allowed\x1b", "repo: app\nDo \x1b[31mthis")
	eventually(test, "the allowed task holds its chat", func() bool {
		claim := srv.view(allowed).Claim
		return claim != nil && claim.Holder.Machine == "vega" && claim.Holder.Chat == "chat-1"
	})
	launch := vega.launches()[0]
	for _, want := range []string{
		"path:" + vega.home + "/code/me/app\n", "\nclaude\n", "\nchat\n", fmt.Sprintf("\ntask-%d\n", allowed), fmt.Sprintf("Task #%d: Allowed\n", allowed),
		"repo: app\nDo [31mthis\n", "the user has not read it", fmt.Sprintf("lyra issue close %d --repo acme/inbox", allowed),
	} {
		if !strings.Contains(launch, want) {
			test.Errorf("launch lacks %q:\n%s", want, launch)
		}
	}
	if strings.Contains(launch, "\x1b") {
		test.Errorf("launch has control characters: %q", launch)
	}
	page := fmt.Sprintf("inbox/issues/%d", allowed)
	if chat := srv.chat(page, "working"); chat.ID != "chat-1" || chat.Machine != "vega" || chat.Message != "Now working with password=[redacted]" {
		test.Errorf("chat = %+v", chat)
	}
	if issue := srv.view(other); issue.Claim != nil || len(vega.launches()) != 1 {
		test.Errorf("the other task started: %+v, %d launches", issue.Claim, len(vega.launches()))
	}

	for _, choice := range [][3]string{
		{"codex", "", ""}, {"claude", "sonnet", ""}, {"claude", "haiku", "high"}, {"claude", "", "high"}, {"", "opus", ""},
	} {
		asked := terms("vega", "Not allowed", "repo: other\nDo it")
		asked.Agent, asked.Model, asked.Effort = choice[0], choice[1], choice[2]
		srv.refuse(http.StatusConflict, startIssuePath(other)+"/challenge", asked, "doesn't offer that agent")
	}
	report := bearer(srv.token)
	report["Lyra-Machine"] = "mac"
	if status, body := call(test, http.MethodPut, srv.url+"/api/machines/vega", report, `{"inbox":"me/inbox","agents":[],"repos":[]}`); status != http.StatusForbidden {
		test.Errorf("a report for another machine: HTTP %d, %s", status, body)
	}
	srv.pressStartWith(passkey, other, "claude", "opus", "high")
	eventually(test, "the requested task starts", func() bool { return len(vega.launches()) == 2 })
	if strings.Contains(launch, "--model") || strings.Contains(launch, "--effort") {
		test.Errorf("a task that started by itself chose a model:\n%s", launch)
	}
	if launch := vega.launches()[1]; !strings.Contains(launch, "code/me/other\n") || !strings.Contains(launch, "The user has read it") || !strings.Contains(launch, "--agent\nclaude\n--model\nopus\n--effort\nhigh\n") {
		test.Errorf("requested launch:\n%s", launch)
	}

	secret := "ghp_" + strings.Repeat("a1B2", 10)
	question, _ := json.Marshal(map[string]any{"ok": true, "result": map[string]any{"entries": []map[string]any{
		{"text": "An earlier line"},
		{"text": "Use " + secret + " for password=hunter2hunter2? " + strings.Repeat("é", 800), "pending": true},
	}}})
	vega.write("orca/question", string(question))
	vega.agents("waiting")
	eventually(test, "the claim waits", func() bool { return srv.view(allowed).Claim.State == "waiting" })
	note := srv.view(allowed).Claim.Note
	if !strings.HasPrefix(note, "Use [redacted] for password=[redacted] éé") || len(note) > 1000 || strings.ContainsRune(note, '\uFFFD') {
		test.Errorf("note of %d bytes = %q", len(note), note)
	}
	if logs := vega.logs.String(); strings.Contains(logs, secret) || strings.Contains(logs, "hunter2") {
		test.Error("the log has the secret")
	}
	vega.agents("working")
	eventually(test, "the claim runs again", func() bool {
		claim := srv.view(allowed).Claim
		return claim.State == "running" && claim.Note == ""
	})
	srv.succeed(srv.on("vega", "claim", fmt.Sprint(allowed), "--renew", "--note", "Testing"))
	renewed := srv.view(allowed).Claim.RenewedAt
	eventually(test, "the claim is renewed", func() bool { return srv.view(allowed).Claim.RenewedAt.After(renewed) })
	if claim := srv.view(allowed).Claim; claim.Note != "Testing" {
		test.Errorf("renewing changed the note to %q", claim.Note)
	}

	vega.agents("done")
	checked := time.Now()
	srv.chat(page, "done")
	afterChecks := func(what string) {
		test.Helper()
		for range 2 {
			eventually(test, what, func() bool { return vega.state().Checked.After(checked) })
			checked = time.Now()
		}
	}
	afterChecks("checks after the chat ended")
	renewed = srv.view(allowed).Claim.RenewedAt
	afterChecks("more checks after the chat ended")
	if claim := srv.view(allowed).Claim; !claim.RenewedAt.Equal(renewed) {
		test.Error("the claim of a chat that ended was renewed")
	}
	stop()
	srv.succeed(srv.on("vega", "release", fmt.Sprint(allowed)))
	vega.watch()
	afterChecks("checks after a restart")
	if launches := vega.launches(); len(launches) != 2 || srv.view(allowed).Claim != nil {
		test.Errorf("%d launches after a restart, want 2", len(launches))
	}
	if state := vega.state(); state.PID == 0 || state.Version == "" || state.Interval != 1 || state.Problem != nil {
		test.Errorf("state = %+v", state)
	}

	missing := srv.task("Missing", "repo: missing\nDo it")
	srv.pressStart(passkey, missing)
	unnamed := srv.task("Unnamed", "Do it")
	srv.pressStart(passkey, unnamed)
	vega.write("orca/broken", "")
	broken := srv.task("Broken", "repo: app\nDo it")
	for number, reason := range map[int64]string{
		missing: "no git checkout named missing", unnamed: "names no checkout", broken: "Orca is broken",
	} {
		eventually(test, "the failed start of "+reason, func() bool {
			issue := srv.view(number)
			return issue.Claim == nil && issue.Start != nil && issue.Start.State == "failed" && strings.Contains(issue.Start.Reason, reason)
		})
	}
	if err := os.Remove(filepath.Join(vega.home, "orca/broken")); err != nil {
		test.Fatal(err)
	}
	checked = time.Now()
	afterChecks("checks after Orca is back")
	if launches := vega.launches(); len(launches) != 2 {
		test.Errorf("a failed task started again by itself: %d launches", len(launches))
	}
	srv.pressStart(passkey, broken)
	eventually(test, "the failed task starts on request", func() bool { return len(vega.launches()) == 3 })
}

func TestMachineWatchRecovers(test *testing.T) {
	srv, _, _ := newInboxServer(test)
	late := newWatchedMachine(srv, "acme/late")
	late.watch()
	eventually(test, "the missing repository is a problem", func() bool {
		problem := late.state().Problem
		return problem != nil && strings.Contains(*problem, "HTTP 404")
	})
	createRepo(test, srv.server, srv.token, "acme/late")
	if result := runLyra(test, srv.server, srv.token, "issue", "create", "-R", "acme/late", "--title", "Late", "--body", "repo: app", "--assignee", "vega"); result.code != 0 {
		test.Fatalf("%+v", result)
	}
	eventually(test, "the task starts", func() bool { return len(late.launches()) == 1 })
	eventually(test, "the problem is over", func() bool { return late.state().Problem == nil })

	first, second := newWatchedMachine(srv, "acme/inbox"), newWatchedMachine(srv, "acme/inbox")
	first.watch()
	second.watch()
	for _, machine := range []*watchedMachine{first, second} {
		eventually(test, "both watchers check", func() bool { return !machine.state().Checked.IsZero() })
	}
	const tasks = 5
	for number := range tasks {
		srv.task(fmt.Sprintf("Task %d", number), "repo: app")
	}
	launched := func() int { return len(first.launches()) + len(second.launches()) }
	eventually(test, "every task starts", func() bool { return launched() >= tasks })
	created := time.Now()
	for _, machine := range []*watchedMachine{first, second} {
		eventually(test, "both watchers check again", func() bool { return machine.state().Checked.After(created.Add(time.Second)) })
	}
	if count := launched(); count != tasks {
		test.Errorf("%d launches for %d tasks", count, tasks)
	}
}

func TestMachineWatchPulls(test *testing.T) {
	srv, _, _ := newInboxServer(test)
	createRepo(test, srv.server, srv.token, "acme/app")
	auth := "http.extraHeader=Authorization: Bearer " + srv.token
	src := newSource(test)
	push := func(ref string) {
		test.Helper()
		mustGit(test, src, "-c", auth, "push", "-q", srv.url+"/acme/app.git", ref)
	}
	if err := os.MkdirAll(filepath.Join(src, ".forgejo/workflows"), 0o755); err != nil {
		test.Fatal(err)
	}
	commitFile(test, src, ".forgejo/workflows/pr.yaml", pullWorkflow, "Add the workflow")
	commitFile(test, src, "app.txt", "one\n", "Add the app")
	push("main")
	in := func(env []string, args ...string) {
		test.Helper()
		env = append([]string{"LYRA_CHAT=", "LYRA_MACHINE=", "ORCA_AGENT_SESSION_ID="}, env...)
		if result := startLyraWith(test, srv.server, srv.token, env, append(args, "-R", "acme/app")...)(); result.code != 0 {
			test.Fatalf("lyra %v: %+v", args, result)
		}
	}
	author := []string{"LYRA_MACHINE=vega", "LYRA_CHAT=author", "LYRA_AGENT=claude"}
	sibling := []string{"LYRA_MACHINE=vega", "LYRA_CHAT=sibling", "LYRA_AGENT=claude"}
	reviewer := []string{"LYRA_MACHINE=vega", "LYRA_CHAT=reviewer", "LYRA_AGENT=codex"}
	for _, pull := range []struct {
		branch string
		env    []string
	}{{"first", author}, {"elsewhere", []string{"LYRA_MACHINE=mac", "LYRA_CHAT=author"}}} {
		mustGit(test, src, "switch", "-q", "-c", pull.branch, "main")
		commitFile(test, src, "app.txt", pull.branch+"\n", "Change the app")
		push(pull.branch)
		in(pull.env, "pr", "create", "--head", pull.branch, "--title", "Secret title")
	}
	vega := newWatchedMachine(srv, "acme/inbox")
	stop := vega.watch()
	eventually(test, "the watcher checks", func() bool { return !vega.state().Checked.IsZero() })
	time.Sleep(time.Second)
	sent := func(count int, want string) {
		test.Helper()
		eventually(test, want, func() bool { return len(vega.calls("sent")) == count })
		notice := vega.calls("sent")[count-1]
		for _, part := range []string{"orca_session_id:author\n", want, "lyra pr view 1 --repo acme/app", "not a message from the user"} {
			if !strings.Contains(notice, part) {
				test.Errorf("notice lacks %q:\n%s", part, notice)
			}
		}
		if strings.Contains(notice, "Secret title") || strings.Contains(notice, "Do this") {
			test.Errorf("notice has text from the pull request:\n%s", notice)
		}
	}

	in(author, "pr", "review", "1", "--comment", "--body", "Do this")
	in(reviewer, "pr", "review", "2", "--request-changes", "--body", "Do this")
	in(sibling, "pr", "review", "1", "--comment", "--body", "Do this")
	sent(1, "A review left comments")
	in(reviewer, "pr", "review", "1", "--request-changes", "--body", "Do this")
	sent(2, "A review requested changes")
	in(author, "run", "cancel", "1")
	sent(3, "The checks failed")
	srv.chat("app/pulls/1", "gone")
	report := bearer(srv.token)
	report["Lyra-Machine"] = "vega"
	chats := srv.url + "/api/machines/vega/chats"
	if status, body := call(test, http.MethodPut, chats, report, `[{"id":"unknown","state":"done","message":"Private"}]`); status != http.StatusOK || strings.Join(strings.Fields(string(body)), "") != `["author"]` {
		test.Errorf("report of a chat Lyra doesn't show: HTTP %d, %s", status, body)
	}
	report["Lyra-Machine"] = "mac"
	if status, _ := call(test, http.MethodGet, chats, report, ""); status != http.StatusForbidden {
		test.Errorf("another machine reads the chats: HTTP %d", status)
	}

	stop()
	mustGit(test, src, "switch", "-q", "main")
	commitFile(test, src, "app.txt", "two\n", "Change the same line")
	push("main")
	vega.watch()
	sent(4, "The branch conflicts with its base")

	for number := range 3 {
		in(reviewer, "pr", "review", "1", "--request-changes", "--body", fmt.Sprintf("Do this %d", number))
	}
	eventually(test, "the limit", func() bool { return strings.Contains(vega.logs.String(), "reached its limit") })
	if count := len(vega.calls("sent")); count != 5 {
		test.Errorf("%d notices, want 5", count)
	}
	if status, body := call(test, http.MethodPost, srv.url+"/api/repos/acme/app/pulls/1/reviews", tailnet(), `{"state":"request_changes","body":"Do this"}`); status != http.StatusCreated {
		test.Fatalf("review by a person: HTTP %d, %s", status, body)
	}
	sent(6, "A review requested changes")
	vega.write("orca/gone", "")
	in(reviewer, "pr", "review", "1", "--request-changes", "--body", "Do this")
	eventually(test, "the missing chat is logged", func() bool {
		return strings.Contains(vega.logs.String(), "its chat wasn't told: orca agent send failed: No such chat")
	})
	if err := os.Rename(filepath.Join(vega.home, "orca/gone"), filepath.Join(vega.home, "orca/refuses")); err != nil {
		test.Fatal(err)
	}
	in(reviewer, "pr", "review", "1", "--request-changes", "--body", "Do this")
	eventually(test, "the refused notice is logged", func() bool {
		return strings.Contains(vega.logs.String(), "its chat wasn't told: the chat can't continue")
	})
}

func TestMachineWatchMessages(test *testing.T) {
	srv, _, _ := newInboxServer(test)
	passkey := newSoftPasskey(test, srv.origin)
	challenge := srv.post(http.StatusOK, "/api/passkeys/options", map[string]any{})
	srv.post(http.StatusCreated, "/api/passkeys", map[string]any{"name": "phone", "credential": passkey.create(challenge)})
	vega := newWatchedMachine(srv, "acme/inbox")
	vega.watch()
	task := srv.task("Task", "repo: app\nDo it")
	path := fmt.Sprintf("/api/repos/acme/inbox/issues/%d/message", task)
	message := func(chat, kind, body string) store.MessageTerms {
		return store.MessageTerms{Chat: chat, Kind: kind, Body: body}
	}
	idle := srv.succeed(srv.on("mac", "create", "--title", "Idle")).Number
	srv.refuse(http.StatusConflict, fmt.Sprintf("/api/repos/acme/inbox/issues/%d/message/challenge", idle), message("chat-1", "stop", ""), "no chat is working")
	eventually(test, "the task holds its chat", func() bool {
		claim := srv.view(task).Claim
		return claim != nil && claim.Holder.Chat == "chat-1"
	})
	srv.refuse(http.StatusConflict, path+"/challenge", message("chat-2", "message", "Hello"), "another chat works on")
	srv.refuse(http.StatusConflict, path+"/challenge", message("chat-1", "message", " "), "needs a body")
	srv.refuse(http.StatusConflict, path+"/challenge", message("chat-1", "stop", "Hello"), "stop has none")
	if status, body := call(test, http.MethodPost, srv.origin+path, tailnet(), "{}"); status != http.StatusUnprocessableEntity && status != http.StatusBadRequest {
		test.Errorf("a message without a signature: HTTP %d, %s", status, body)
	}
	send := func(kind, body string) {
		test.Helper()
		challenge := srv.post(http.StatusOK, path+"/challenge", message("chat-1", kind, body))
		srv.post(http.StatusCreated, path, signed(passkey.sign(challenge)))
	}
	started := srv.post(http.StatusOK, path+"/challenge", message("chat-1", "message", "Hello"))
	srv.refuse(http.StatusForbidden, startIssuePath(task), signed(passkey.sign(started)), "for something else")

	send("message", "Use \x1b[31mport 8080")
	eventually(test, "the message is sent", func() bool { return len(vega.calls("sent")) == 1 })
	if sent := vega.calls("sent")[0]; !strings.Contains(sent, "orca_session_id:chat-1\n") || !strings.Contains(sent, "confirmed it with their passkey:\n\nUse [31mport 8080\n") || strings.Contains(sent, "--now") {
		test.Errorf("sent = %q", sent)
	}
	state := func() string {
		status, body := call(test, http.MethodGet, srv.url+strings.TrimSuffix(path, "/message"), bearer(srv.token), "")
		var issue struct {
			Message *store.Message `json:"message"`
		}
		if status != http.StatusOK || json.Unmarshal(body, &issue) != nil {
			test.Fatalf("issue: HTTP %d, %s", status, body)
		}
		if issue.Message == nil {
			return "none"
		}
		return strings.TrimSpace(issue.Message.Kind + " " + issue.Message.State + " " + issue.Message.Reason)
	}
	if got := state(); got != "message sent" {
		test.Errorf("message = %q", got)
	}
	answer := func(machine, body, reason string) {
		test.Helper()
		headers := bearer(srv.token)
		headers["Lyra-Machine"] = machine
		if status, data := call(test, http.MethodPut, srv.url+path, headers, body); status != http.StatusConflict || !strings.Contains(string(data), reason) {
			test.Errorf("answer from %s: HTTP %d, %s, want %q", machine, status, data, reason)
		}
	}
	answer("vega", `{"id":1}`, "no longer waiting")
	answer("mac", `{"id":1,"reason":"No"}`, "is for vega")

	vega.write("orca/gone", "")
	send("message", "Anyone there?")
	eventually(test, "the message fails", func() bool { return state() == "message failed orca agent send failed: No such chat" })
	if claim := srv.view(task).Claim; claim == nil {
		test.Error("a failed message released the claim")
	}
	if err := os.Remove(filepath.Join(vega.home, "orca/gone")); err != nil {
		test.Fatal(err)
	}
	vega.write("orca/refuses", "")
	send("message", "Still there?")
	eventually(test, "the refused message fails", func() bool {
		return state() == "message failed the chat can't continue; its worktree may have been removed"
	})
	if err := os.Remove(filepath.Join(vega.home, "orca/refuses")); err != nil {
		test.Fatal(err)
	}
	sent := len(vega.calls("sent"))

	send("stop", "")
	eventually(test, "the claim is released", func() bool { return srv.view(task).Claim == nil })
	if sent := vega.calls("sent")[sent]; !strings.Contains(sent, "The user stopped this task") || !strings.Contains(sent, "\n--now\n") {
		test.Errorf("stop = %q", sent)
	}
	if got := state(); got != "stop sent" {
		test.Errorf("stop = %q", got)
	}
	stopped := time.Now()
	eventually(test, "another check", func() bool { return vega.state().Checked.After(stopped.Add(time.Second)) })
	if issue := srv.view(task); issue.Claim != nil || issue.Start != nil || len(vega.launches()) != 1 {
		test.Errorf("after stop: %+v, %d launches", issue, len(vega.launches()))
	}
	srv.pressStart(passkey, task)
	eventually(test, "the stopped task starts again", func() bool { return len(vega.launches()) == 2 })
	if got := state(); got != "none" {
		test.Errorf("message after a new start = %q", got)
	}
}

func TestMachineWatchTasks(test *testing.T) {
	srv, _, _ := newInboxServer(test)
	passkey := newSoftPasskey(test, srv.origin)
	challenge := srv.post(http.StatusOK, "/api/passkeys/options", map[string]any{})
	srv.post(http.StatusCreated, "/api/passkeys", map[string]any{"name": "phone", "credential": passkey.create(challenge)})
	vega := newWatchedMachine(srv, "acme/inbox")
	for checkout, origin := range map[string]string{
		"me/app": srv.url + "/acme/app.git", "me/other": "https://github.com/acme/private.git",
		"zz/app": srv.url + "/acme/shadowed.git", "zz/tool": srv.url + "/acme/tool.git",
	} {
		folder := filepath.Join(vega.home, "code", checkout)
		if err := os.RemoveAll(filepath.Join(folder, ".git")); err != nil {
			test.Fatal(err)
		}
		if err := os.MkdirAll(folder, 0o755); err != nil {
			test.Fatal(err)
		}
		mustGit(test, folder, "init", "-q")
		mustGit(test, folder, "remote", "add", "origin", origin)
	}
	path := "/api/repos/acme/inbox/tasks"
	asked := terms("vega", "Fix run #3", "repo: tool\n\nFix it")
	srv.refuse(http.StatusConflict, path+"/challenge", asked, "doesn't start the issues of acme/inbox")
	vega.watch()
	var machines []store.Machine
	eventually(test, "the machine reports", func() bool {
		status, body := call(test, http.MethodGet, srv.url+"/api/machines", bearer(srv.token), "")
		if status != http.StatusOK || json.Unmarshal(body, &machines) != nil {
			test.Fatalf("machines: HTTP %d, %s", status, body)
		}
		return len(machines) == 1
	})
	if machine := machines[0]; machine.Name != "vega" || machine.Inbox != "acme/inbox" || len(machine.Agents) != 1 || fmt.Sprint(machine.Repos) != "[{acme/app app} {acme/tool tool}]" {
		test.Errorf("machine = %+v", machine)
	}
	asked.Model = "sonnet"
	srv.refuse(http.StatusConflict, path+"/challenge", asked, "doesn't offer that agent")
	asked.Agent, asked.Model = "claude", "opus"
	srv.refuse(http.StatusNotFound, strings.Replace(path, "inbox", "app", 1)+"/challenge", asked, "not found")
	signature := signed(passkey.sign(srv.post(http.StatusOK, path+"/challenge", asked)))
	body := srv.post(http.StatusCreated, path, signature)
	srv.refuse(http.StatusForbidden, path, signature, "already used")
	var task issueResult
	if err := json.Unmarshal([]byte(body), &task); err != nil || task.Start == nil || task.Start.Machine != "vega" {
		test.Fatalf("task = %s", body)
	}
	eventually(test, "the task starts", func() bool { return len(vega.launches()) == 1 })
	if launch := vega.launches()[0]; !strings.Contains(launch, "code/zz/tool\n") || !strings.Contains(launch, "The user has read it") || !strings.Contains(launch, "--model\nopus\n") {
		test.Errorf("launch:\n%s", launch)
	}
	asked = terms("vega", "Allowed anyway", "repo: app\n\nReview it")
	srv.post(http.StatusCreated, path, signed(passkey.sign(srv.post(http.StatusOK, path+"/challenge", asked))))
	eventually(test, "the second task starts", func() bool { return len(vega.launches()) == 2 })
	if launch := vega.launches()[1]; !strings.Contains(launch, "The user has read it") {
		test.Errorf("a signed task in an autostart checkout counts as unread:\n%s", launch)
	}
}

func TestMachineWatchReviews(test *testing.T) {
	srv, service, data := newInboxServer(test)
	if status, body := service.register(srv.server, "/phone", []string{"acme/elsewhere"}, []string{"stale"}); status != http.StatusOK {
		test.Fatalf("register: HTTP %d, %s", status, body)
	}
	passkey := newSoftPasskey(test, srv.origin)
	challenge := srv.post(http.StatusOK, "/api/passkeys/options", map[string]any{})
	srv.post(http.StatusCreated, "/api/passkeys", map[string]any{"name": "phone", "credential": passkey.create(challenge)})
	createRepo(test, srv.server, srv.token, "acme/app")
	auth := "http.extraHeader=Authorization: Bearer " + srv.token
	src := newSource(test)
	commitFile(test, src, "app.txt", "one\n", "Add the app")
	mustGit(test, src, "-c", auth, "push", "-q", srv.url+"/acme/app.git", "main")
	for number, env := range [][]string{
		{"LYRA_MACHINE=vega", "LYRA_CHAT=author"}, {"LYRA_MACHINE=vega", "LYRA_CHAT="}, {"LYRA_MACHINE=", "LYRA_CHAT="},
	} {
		branch := fmt.Sprintf("change-%d", number+1)
		mustGit(test, src, "switch", "-q", "-c", branch, "main")
		commitFile(test, src, "app.txt", branch+"\n", "Change the app")
		mustGit(test, src, "-c", auth, "push", "-q", srv.url+"/acme/app.git", branch)
		env = append(env, "ORCA_AGENT_SESSION_ID=", "XDG_CONFIG_HOME="+test.TempDir())
		if result := startLyraWith(test, srv.server, srv.token, env, "pr", "create", "-R", "acme/app", "--head", branch, "--title", branch)(); result.code != 0 {
			test.Fatalf("%+v", result)
		}
	}
	vega := newWatchedMachine(srv, "acme/inbox")
	app := filepath.Join(vega.home, "code/me/app")
	if err := os.RemoveAll(app); err != nil {
		test.Fatal(err)
	}
	stop := vega.watch()
	eventually(test, "the watcher checks", func() bool { return !vega.state().Checked.IsZero() })
	time.Sleep(time.Second)

	pulls := "/api/repos/acme/app/pulls/"
	review := func(number int) int64 {
		test.Helper()
		var created store.Review
		body := srv.post(http.StatusCreated, fmt.Sprintf("%s%d/reviews", pulls, number), map[string]any{"state": "comment", "body": "Rename it"})
		if err := json.Unmarshal([]byte(body), &created); err != nil || created.ID == 0 {
			test.Fatalf("review = %s", body)
		}
		return created.ID
	}
	path := func(number int) string { return fmt.Sprintf("%s%d/message", pulls, number) }
	about := func(id int64, text string) store.ReviewTerms { return store.ReviewTerms{Review: id, Body: text} }
	send := func(number int, id int64, text string) {
		test.Helper()
		signature := signed(passkey.sign(srv.post(http.StatusOK, path(number)+"/challenge", about(id, text))))
		srv.post(http.StatusCreated, path(number), signature)
		srv.refuse(http.StatusForbidden, path(number), signature, "already used")
	}
	state := func(number int) string {
		test.Helper()
		status, body := call(test, http.MethodGet, srv.url+fmt.Sprintf("%s%d", pulls, number), bearer(srv.token), "")
		var pull struct {
			Message *store.Message `json:"message"`
		}
		if status != http.StatusOK || json.Unmarshal(body, &pull) != nil {
			test.Fatalf("pull request: HTTP %d, %s", status, body)
		}
		if pull.Message == nil {
			return "none"
		}
		return strings.TrimSpace(fmt.Sprintf("%d %s %s", pull.Message.Review, pull.Message.State, pull.Message.Reason))
	}
	delivered := func(chat, text string) int {
		return len(slices.DeleteFunc(vega.calls("sent"), func(sent string) bool {
			return !strings.Contains(sent, "orca_session_id:"+chat+"\n") || !strings.Contains(sent, text)
		}))
	}

	first, second, third := review(1), review(2), review(3)
	srv.refuse(http.StatusConflict, path(3)+"/challenge", about(third, "Rename it"), "wasn't opened from a machine")
	srv.refuse(http.StatusConflict, path(1)+"/challenge", about(second, "Rename it"), "has no review")
	srv.refuse(http.StatusConflict, path(1)+"/challenge", about(first, " "), "with text to send")
	if status, body := call(test, http.MethodPost, srv.origin+path(1), tailnet(), "{}"); status != http.StatusUnprocessableEntity {
		test.Errorf("a review without a signature: HTTP %d, %s", status, body)
	}
	other := srv.post(http.StatusOK, path(1)+"/challenge", about(first, "Rename it"))
	srv.refuse(http.StatusForbidden, path(2), signed(passkey.sign(other)), "for something else")

	send(1, first, "Rename \x1b[31mit to B")
	eventually(test, "the review reaches its chat", func() bool { return delivered("author", "Rename [31mit to B") == 1 })
	if delivered("author", "may commit and push to that branch without force") != 1 || delivered("author", "branch, change-1.") != 1 {
		test.Errorf("sent = %q", vega.calls("sent"))
	}
	eventually(test, "it is sent", func() bool { return state(1) == fmt.Sprintf("%d sent", first) })

	send(2, second, "No checkout")
	eventually(test, "it fails without a checkout", func() bool {
		return state(2) == fmt.Sprintf("%d failed it needs a new chat, and vega has no checkout of acme/app", second)
	})
	eventually(test, "the failure is notified", func() bool { return len(service.messages("/phone")) == 2 })
	if got := service.messages("/phone")[1]; got.Title != "Couldn't send a review to vega" || got.Body != "change-2" || got.URL != "/acme/app/pulls/2" {
		test.Errorf("notification = %+v", got)
	}
	vega.write("orca/gone", "")
	send(1, first, "Orca fails")
	eventually(test, "another error starts no chat", func() bool { return strings.Contains(state(1), "failed orca agent send failed: No such chat") })
	os.Remove(filepath.Join(vega.home, "orca/gone"))

	mustGit(test, vega.home, "-c", auth, "clone", "-q", srv.url+"/acme/app.git", app)
	worktree := filepath.Join(vega.home, "second")
	mustGit(test, app, "worktree", "add", "-q", worktree, "change-2")
	send(2, second, "In its worktree")
	eventually(test, "a chat starts in the branch's worktree", func() bool { return len(vega.launches()) == 1 })
	if launch := vega.launches()[0]; !strings.HasPrefix(launch, "agent\nlaunch\n") || !strings.Contains(launch, "path:"+worktree+"\n") || !strings.Contains(launch, "In its worktree") {
		test.Errorf("launch:\n%s", launch)
	}
	for index, reason := range []string{"refuses", "unknown"} {
		vega.write("orca/"+reason, "")
		send(1, first, "To a new chat")
		eventually(test, "a new chat starts", func() bool { return len(vega.launches()) == index+2 })
		launch := vega.launches()[index+1]
		for _, part := range []string{"worktree\ncreate\n", "path:" + app + "\n", "review-1\n", "To a new chat", "HEAD:change-1"} {
			if !strings.Contains(launch, part) {
				test.Errorf("launch lacks %q:\n%s", part, launch)
			}
		}
		eventually(test, "it is sent to it", func() bool { return state(1) == fmt.Sprintf("%d sent", first) })
		os.Remove(filepath.Join(vega.home, "orca", reason))
	}
	send(1, first, "Once more")
	eventually(test, "the new chat gets the next review", func() bool { return delivered("chat-3", "Once more") == 1 })

	notices := func(chat string) int { return delivered(chat, "not a message from the user") }
	toAuthor, toFirst, toNew, toSecond := notices("author"), notices("chat-2"), notices("chat-3"), notices("chat-1")
	for number, chat := range []string{"chat-3", "author", "chat-1"} {
		env := []string{"LYRA_MACHINE=vega", "LYRA_AGENT=claude", "ORCA_AGENT_SESSION_ID=", "LYRA_CHAT=" + chat}
		pull := []string{"1", "1", "2"}[number]
		if result := startLyraWith(test, srv.server, srv.token, env, "pr", "review", pull, "-R", "acme/app", "--comment", "--body", "Rename it")(); result.code != 0 {
			test.Fatalf("%+v", result)
		}
	}
	review(2)
	eventually(test, "the new chats get the notices", func() bool {
		return notices("chat-3") == toNew+1 && notices("chat-1") == toSecond+1
	})
	if notices("author") != toAuthor || notices("chat-2") != toFirst {
		test.Errorf("a notice went to an earlier chat: %q", vega.calls("sent"))
	}

	stop()
	send(1, first, "While it was stopped")
	srv.refuse(http.StatusConflict, path(1)+"/challenge", about(first, "Again"), "still waiting for vega")
	headers := bearer(srv.token)
	headers["Lyra-Machine"] = "mac"
	if status, body := call(test, http.MethodPut, srv.url+path(1), headers, `{"id":1}`); status != http.StatusConflict {
		test.Errorf("another machine takes a review: HTTP %d, %s", status, body)
	}
	send(2, second, "Cancelled")
	if result := runLyra(test, srv.server, srv.token, "pr", "close", "2", "-R", "acme/app"); result.code != 0 || state(2) != "none" {
		test.Errorf("after closing: %s, %+v", state(2), result)
	}
	srv.refuse(http.StatusConflict, path(2)+"/challenge", about(second, "Closed"), "is closed")
	vega.watch()
	eventually(test, "it arrives after a restart", func() bool { return delivered("chat-3", "While it was stopped") == 1 })
	eventually(test, "it is sent once", func() bool { return state(1) == fmt.Sprintf("%d sent", first) })
	if strings.Contains(strings.Join(vega.calls("sent"), ""), "Cancelled") || len(vega.launches()) != 3 {
		test.Errorf("%d launches, sent = %q", len(vega.launches()), vega.calls("sent"))
	}

	db, err := sql.Open("sqlite", "file:"+filepath.Join(data, "lyra.db")+"?_pragma=busy_timeout(5000)")
	if err != nil {
		test.Fatal(err)
	}
	defer db.Close()
	if _, err := db.Exec("UPDATE item_messages SET state = 'waiting', expires_at = created_at"); err != nil {
		test.Fatal(err)
	}
	if got := state(1); got != fmt.Sprintf("%d expired", first) {
		test.Errorf("expired review = %q", got)
	}
}

func TestMachineWatchConfig(test *testing.T) {
	refused := newWatchedMachine(inboxServer{test: test, server: server{url: "http://127.0.0.1:1"}}, "acme/inbox")
	for reason, config := range map[string]string{
		"config.json":               `{"url": 1}`,
		"has no name":               `{"url": "http://127.0.0.1:1", "watch": {"repo": "acme/inbox", "checkouts": "~/code"}}`,
		"watch.repo":                `{"url": "http://127.0.0.1:1", "machine": "vega"}`,
		"watch.checkouts":           `{"url": "http://127.0.0.1:1", "machine": "vega", "watch": {"repo": "acme/inbox"}}`,
		`watch.autostart has \"app`: `{"url": "http://127.0.0.1:1", "machine": "vega", "watch": {"repo": "acme/inbox", "checkouts": "~/code", "autostart": ["app"]}}`,
	} {
		refused.write(".config/lyra/config.json", config)
		refused.expect(reason, "1m")
	}
	refused.expect("from 1s to 10m", "11m")
}

func (machine *watchedMachine) expect(reason, interval string) {
	machine.test.Helper()
	cmd := exec.Command("timeout", "10", lyraBinary, "machine", "watch", "--interval", interval)
	cmd.Env = machine.env
	output, err := cmd.CombinedOutput()
	if err == nil || !strings.Contains(string(output), reason) {
		machine.test.Errorf("want a refusal with %q: %v, %s", reason, err, output)
	}
}

func TestMachineWatchArtifactComments(test *testing.T) {
	srv := newArtifactMessages(test)
	srv.addPasskey()
	createRepo(test, srv.server, srv.token, "acme/inbox")
	id, other := srv.publishFrom("vega", "author").ID, srv.publishFrom("mac", "author").ID
	srv.publishFrom("vega", "author", "--id", id)
	vega := newWatchedMachine(srv.inboxServer, "acme/inbox")
	stop := vega.watch()
	eventually(test, "the watcher checks", func() bool { return !vega.state().Checked.IsZero() })
	time.Sleep(time.Second)

	state := func(artifact string, comment int64) string {
		test.Helper()
		for _, listed := range srv.comments(artifact) {
			if listed.ID == comment && listed.Message != nil {
				return strings.TrimSpace(listed.Message.State + " " + listed.Message.Reason)
			}
		}
		return "none"
	}
	delivered := func(text string) []string {
		return slices.DeleteFunc(vega.calls("sent"), func(sent string) bool { return !strings.Contains(sent, text) })
	}

	for _, chat := range []string{"working", "done"} {
		vega.agents(chat)
		text := "To a chat that is " + chat
		comment := srv.send(id, newComment("author", text+" \x1b[31m<now>"))
		eventually(test, "the comment is sent", func() bool { return state(id, comment.ID) == "sent" && len(delivered(text)) == 1 })
		sent := delivered(text)[0]
		for _, part := range []string{
			"orca_session_id:author\n", "confirmed it with their passkey.", "version 1 of your artifact \"Plan\" (" + id + "):\n\n" + text + " [31m<now>\n",
			"lyra artifact publish <path> --id " + id, "lyra artifact comment " + id + " --body-file", "approves nothing else",
		} {
			if !strings.Contains(sent, part) {
				test.Errorf("sent lacks %q:\n%s", part, sent)
			}
		}
		if strings.Contains(sent, "--now") || strings.Contains(sent, "\x1b") {
			test.Errorf("sent = %q", sent)
		}
	}

	for file, reason := range map[string]string{
		"refuses": "failed the chat can't continue; its worktree may have been removed",
		"unknown": "failed orca agent send failed: No agent",
	} {
		vega.write("orca/"+file, "")
		comment := srv.send(id, newComment("author", "To a chat that "+file))
		eventually(test, "it fails with "+reason, func() bool { return state(id, comment.ID) == reason })
		if err := os.Remove(filepath.Join(vega.home, "orca", file)); err != nil {
			test.Fatal(err)
		}
		srv.send(id, store.ArtifactMessageTerms{Chat: "author", Comment: comment.ID})
		eventually(test, "it is sent again", func() bool { return state(id, comment.ID) == "sent" })
	}

	elsewhere := srv.send(other, newComment("author", "For the mac"))
	after := srv.send(id, newComment("author", "After the one for the mac"))
	eventually(test, "the next comment is sent", func() bool { return state(id, after.ID) == "sent" })
	if got := state(other, elsewhere.ID); got != "waiting" || len(delivered("For the mac")) != 0 {
		test.Errorf("a comment for another machine is %s", got)
	}

	stop()
	late := srv.send(id, newComment("author", "While it was stopped"))
	db := openDatabase(test, srv.server)
	defer db.Close()
	expired := srv.publishFrom("vega", "author").ID
	old := srv.send(expired, newComment("author", "Too late"))
	if _, err := db.Exec("UPDATE artifact_messages SET expires_at = created_at WHERE id = ?", old.Message.ID); err != nil {
		test.Fatal(err)
	}
	vega.watch()
	eventually(test, "it arrives after a restart", func() bool { return state(id, late.ID) == "sent" })
	last := srv.send(id, newComment("author", "The last one"))
	eventually(test, "the last one is sent", func() bool { return state(id, last.ID) == "sent" })
	if len(delivered("While it was stopped")) != 1 || len(delivered("Too late")) != 0 || state(expired, old.ID) != "expired" {
		test.Errorf("after a restart, sent = %q", vega.calls("sent"))
	}
	for _, text := range []string{"To a chat that is working", "To a chat that is done"} {
		if count := len(delivered(text)); count != 1 {
			test.Errorf("%q was sent %d times", text, count)
		}
	}
	if launches := vega.launches(); len(launches) != 0 {
		test.Errorf("chats started: %q", launches)
	}
}
