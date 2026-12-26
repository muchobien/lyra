package e2e

import (
	"encoding/json"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/muchobien/lyra/internal/store"
)

func TestClaims(test *testing.T) {
	srv := startServerAt(test, "127.0.0.1:"+freePort(test), filepath.Join(test.TempDir(), "data"), "127.0.0.1", "--job-stale-after", "2s")
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/demo")
	for _, title := range []string{"First", "Second"} {
		lyraJSON(test, srv, token, &issueResult{}, "issue", "create", "-R", "acme/demo", "--title", title)
	}
	on := func(machine string, args ...string) cliResult {
		test.Helper()
		args = append([]string{"issue", args[0], "-R", "acme/demo"}, args[1:]...)
		return startLyraWith(test, srv, token, []string{"LYRA_MACHINE=" + machine, "LYRA_SESSION=on-" + machine}, args...)()
	}
	succeed := func(result cliResult) issueResult {
		test.Helper()
		var issue issueResult
		if result.code != 0 {
			test.Fatalf("exit %d: %s", result.code, result.stderr)
		}
		if err := json.Unmarshal([]byte(result.stdout), &issue); err != nil {
			test.Fatal(err)
		}
		return issue
	}
	refused := func(result cliResult, reason string) {
		test.Helper()
		if result.code != 1 || !strings.Contains(result.stderr, reason) {
			test.Errorf("want a refusal with %q: %+v", reason, result)
		}
	}
	expired := func() string {
		test.Helper()
		return runLyra(test, srv, token, "event", "list", "--repo", "acme/demo", "--limit", "100", "--jq", `[.[] | select(.action == "issue.claim_expired")] | length`).stdout
	}

	waiting := []func() cliResult{}
	for range 6 {
		waiting = append(waiting, startLyraWith(test, srv, token, []string{"LYRA_MACHINE=mac", "LYRA_SESSION=on-mac"}, "issue", "claim", "-R", "acme/demo", "1"))
	}
	winners := 0
	for _, wait := range waiting {
		if result := wait(); result.code == 0 {
			winners++
		} else {
			refused(result, "#1 is claimed by e2e-agent on mac")
		}
	}
	if winners != 1 {
		test.Errorf("%d of 6 simultaneous claims won, want 1", winners)
	}
	claimed := succeed(on("vega", "view", "1"))
	if claimed.Claim == nil || claimed.Claim.State != "running" || claimed.Claim.Holder.Machine != "mac" || claimed.Claim.Holder.Session != "on-mac" ||
		claimed.Claim.ExpiresAt.Sub(claimed.Claim.ClaimedAt) != 15*time.Minute {
		test.Fatalf("claim = %+v", claimed.Claim)
	}

	refused(on("vega", "claim", "1", "--renew"), "claimed by e2e-agent on mac")
	refused(on("vega", "release", "1"), "claimed by e2e-agent on mac")
	refused(on("vega", "claim", "2", "--renew"), "#2 isn't claimed")
	refused(on("vega", "release", "2"), "#2 isn't claimed")
	refused(on("vega", "claim", "9"), "issue not found")
	refused(on("vega", "claim", "2", "--note", strings.Repeat("x", 1025)), "at most 1 KiB")
	for _, ttl := range []string{"500ms", "0", "-1m"} {
		if result := on("vega", "claim", "2", "--ttl", ttl); result.code != 2 {
			test.Errorf("--ttl %s: %+v", ttl, result)
		}
	}

	renewed := succeed(on("mac", "claim", "1", "--renew"))
	if renewed.EventID != 0 || !renewed.UpdatedAt.Equal(claimed.UpdatedAt) || !renewed.Claim.ExpiresAt.After(claimed.Claim.ExpiresAt) {
		test.Errorf("renewal without changes = %+v %+v", renewed, renewed.Claim)
	}
	asked := succeed(on("mac", "claim", "1", "--renew", "--state", "waiting", "--note", "Merge it?"))
	if asked.EventID == 0 || asked.Claim.State != "waiting" || asked.Claim.Note != "Merge it?" {
		test.Errorf("waiting = %+v %+v", asked, asked.Claim)
	}
	if kept := succeed(on("mac", "claim", "1", "--renew")); kept.EventID != 0 || kept.Claim.State != "waiting" || kept.Claim.Note != "Merge it?" {
		test.Errorf("a renewal keeps state and note: %+v %+v", kept, kept.Claim)
	}
	for state, want := range map[string]string{"waiting": "1\n", "none": "2\n", "running": "", "stale": ""} {
		if result := on("vega", "list", "--claim", state, "--jq", ".[].number"); result.code != 0 || result.stdout != want {
			test.Errorf("list --claim %s: %+v, want %q", state, result, want)
		}
	}
	refused(on("vega", "list", "--claim", "bogus"), "claim must be one of")

	if quiet := on("vega", "wait", "1", "--since", "0", "--timeout", "1s"); quiet.code != 8 {
		test.Errorf("wait returned on a claim event: %+v", quiet)
	}
	var event store.Event
	lyraJSON(test, srv, token, &event, "issue", "wait", "-R", "acme/demo", "1", "--since", "0", "--for", "claim_changed", "--timeout", "5s")
	if event.Action != "issue.claim_changed" || !strings.Contains(string(event.Data), "Merge it?") {
		test.Errorf("wait --for claim_changed = %+v %s", event, event.Data)
	}

	if closed := succeed(on("vega", "close", "1")); closed.Claim != nil {
		test.Errorf("claim after closing = %+v", closed.Claim)
	}
	refused(on("mac", "claim", "1"), "#1 is closed")
	if reopened := succeed(on("vega", "reopen", "1")); reopened.Claim != nil {
		test.Errorf("claim after reopening = %+v", reopened.Claim)
	}

	succeed(on("mac", "claim", "2", "--ttl", "2s"))
	lyraJSON(test, srv, token, &event, "issue", "wait", "-R", "acme/demo", "2", "--since", "0", "--for", "claim_expired", "--timeout", "15s")
	if event.Action != "issue.claim_expired" || !strings.Contains(string(event.Data), `"mac"`) {
		test.Errorf("expiry = %+v %s", event, event.Data)
	}
	if stale := succeed(on("vega", "view", "2")); stale.Claim == nil || stale.Claim.State != "stale" || stale.Claim.Holder.Machine != "mac" {
		test.Errorf("stale claim = %+v", stale.Claim)
	}
	time.Sleep(2500 * time.Millisecond)
	if count := expired(); count != "1\n" {
		test.Errorf("claim_expired events for one expiry: %q", count)
	}
	if revived := succeed(on("mac", "claim", "2", "--renew", "--ttl", "1s")); revived.Claim.State != "running" || revived.EventID == 0 {
		test.Errorf("renewing a stale claim = %+v %+v", revived, revived.Claim)
	}
	time.Sleep(1200 * time.Millisecond)
	if taken := succeed(on("vega", "claim", "2")); taken.Claim.Holder.Machine != "vega" || taken.Claim.State != "running" {
		test.Errorf("taking over a stale claim = %+v", taken.Claim)
	}
	refused(on("mac", "claim", "2", "--renew"), "claimed by e2e-agent on vega")
	if released := succeed(on("mac", "release", "2", "--force")); released.Claim != nil || released.EventID == 0 {
		test.Errorf("release --force = %+v", released)
	}
	succeed(on("vega", "claim", "2"))
	if released := succeed(on("vega", "release", "2")); released.Claim != nil {
		test.Errorf("release = %+v", released)
	}

	if result := runLyra(test, srv, createToken(test, srv, `{"name":"reader","scope":"read"}`), "issue", "claim", "-R", "acme/demo", "2"); result.code != 1 || !strings.Contains(result.stderr, "lacks write") {
		test.Errorf("claim with a read token: %+v", result)
	}
}
