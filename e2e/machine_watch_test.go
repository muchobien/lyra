package e2e

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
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
		list = append(list, map[string]string{"orcaSessionId": fmt.Sprintf("chat-%d", number+1), "state": state})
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
	files, _ := filepath.Glob(filepath.Join(machine.home, "orca", "launch-*"))
	launches := []string{}
	for _, file := range files {
		launch, err := os.ReadFile(file)
		if err != nil {
			machine.test.Fatal(err)
		}
		launches = append(launches, string(launch))
	}
	return launches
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

func (srv inboxServer) pressStart(passkey *softPasskey, number int64) {
	srv.test.Helper()
	issue := srv.view(number)
	challenge := srv.post(http.StatusOK, startIssuePath(number)+"/challenge", terms("vega", issue.Title, issue.Body))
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
	if issue := srv.view(other); issue.Claim != nil || len(vega.launches()) != 1 {
		test.Errorf("the other task started: %+v, %d launches", issue.Claim, len(vega.launches()))
	}

	srv.pressStart(passkey, other)
	eventually(test, "the requested task starts", func() bool { return len(vega.launches()) == 2 })
	if launch := vega.launches()[1]; !strings.Contains(launch, "code/me/other\n") || !strings.Contains(launch, "The user has read it") {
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
