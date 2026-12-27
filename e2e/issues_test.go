package e2e

import (
	"encoding/json"
	"fmt"
	"maps"
	"net/http"
	"slices"
	"strings"
	"testing"

	"github.com/muchobien/lyra/internal/store"
)

type issueResult struct {
	store.Item
	EventID  int64           `json:"event_id"`
	Comments []store.Comment `json:"comments"`
}

func browserCall(test *testing.T, method, target, body string, headers map[string]string) (int, string) {
	test.Helper()
	all := tailnet()
	maps.Copy(all, headers)
	status, data := call(test, method, target, all, body)
	return status, string(data)
}

func TestIssues(test *testing.T) {
	srv := startServer(test, "127.0.0.1")
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/demo")
	issue := func(args ...string) issueResult {
		test.Helper()
		var result issueResult
		lyraJSON(test, srv, token, &result, append([]string{"issue", args[0], "-R"}, args[1:]...)...)
		return result
	}
	numbers := func(args ...string) string {
		test.Helper()
		return runLyra(test, srv, token, append([]string{"issue", "list", "-R", "acme/demo", "--jq", `[.[].number] | map(tostring) | join(",")`}, args...)...).stdout
	}

	var label store.Label
	lyraJSON(test, srv, token, &label, "label", "create", "-R", "acme/demo", "bug", "--color", "#D73A4A", "--description", "Something is broken")
	if label.Name != "bug" || label.Color != "d73a4a" {
		test.Errorf("label create = %+v", label)
	}
	for _, args := range [][]string{
		{"label", "create", "-R", "acme/demo", "bug"},
		{"label", "create", "-R", "acme/demo", "a,b"},
		{"label", "create", "-R", "acme/demo", "docs", "--color", "red"},
		{"issue", "create", "-R", "acme/demo", "--title", "Unknown label", "--label", "nope"},
		{"issue", "view", "-R", "acme/demo", "99"},
	} {
		if result := runLyra(test, srv, token, args...); result.code != 1 {
			test.Errorf("lyra %s: exit %d, want 1: %s", strings.Join(args, " "), result.code, result.stderr)
		}
	}
	for _, args := range [][]string{
		{"issue", "create", "-R", "acme/demo"},
		{"issue", "edit", "-R", "acme/demo", "1"},
		{"issue", "comment", "-R", "acme/demo", "1"},
		{"issue", "comment", "-R", "acme/demo", "1", "--body", "x", "--body-file", "-"},
	} {
		if result := runLyra(test, srv, token, args...); result.code != 2 {
			test.Errorf("lyra %s: exit %d, want 2: %s", strings.Join(args, " "), result.code, result.stderr)
		}
	}

	crash := issue("create", "acme/demo", "--title", "  Crash on start  ", "--body", "Steps:\n\n1. run", "--label", "bug", "--assignee", "@me")
	if crash.Number != 1 || crash.Title != "Crash on start" || crash.State != "open" || crash.EventID == 0 ||
		fmt.Sprint(crash.Labels) != "[bug]" || fmt.Sprint(crash.Assignees) != "[e2e-agent]" ||
		crash.Author != (store.Actor{User: login, Via: "token:admin", Agent: "e2e-agent", Session: "session-123", Machine: "e2e-machine", Chat: "e2e-chat"}) {
		test.Errorf("issue create = %+v", crash)
	}
	docs := issue("create", "acme/demo", "--title", "Write docs")
	if docs.Number != 2 {
		test.Errorf("second issue number %d, want 2 (a failed create must not use a number)", docs.Number)
	}
	if got := numbers(); got != "2,1\n" {
		test.Errorf("open issues %q", got)
	}
	if got := numbers("--label", "bug"); got != "1\n" {
		test.Errorf("issues labeled bug %q", got)
	}
	if got := numbers("--assignee", "@me"); got != "1\n" {
		test.Errorf("issues assigned to @me %q", got)
	}
	if owned := issue("edit", "acme/demo", "2", "--add-assignee", "@owner"); fmt.Sprint(owned.Assignees) != "["+login+"]" {
		test.Errorf("issue assigned to @owner = %+v", owned.Assignees)
	}
	if got := numbers("--assignee", "@owner"); got != "2\n" {
		test.Errorf("issues assigned to @owner %q", got)
	}
	var assigned store.Event
	lyraJSON(test, srv, token, &assigned, "event", "wait", "--assignee", "@owner", "--since", fmt.Sprint(crash.EventID), "--timeout", "5s")
	if assigned.Item != 2 || !strings.Contains(string(assigned.Data), login) {
		test.Errorf("event wait --assignee @owner = %+v %s", assigned, assigned.Data)
	}
	if disowned := issue("edit", "acme/demo", "2", "--remove-assignee", "@owner"); len(disowned.Assignees) != 0 {
		test.Errorf("issue unassigned from @owner = %+v", disowned.Assignees)
	}

	var comment struct {
		store.Comment
		EventID int64 `json:"event_id"`
	}
	lyraJSON(test, srv, token, &comment, "issue", "comment", "-R", "acme/demo", "1", "--body", "Looking into it")
	var commented store.Event
	lyraJSON(test, srv, token, &commented, "event", "wait", "--repo", "acme/demo", "--action", "issue.comment", "--since", fmt.Sprint(crash.EventID), "--timeout", "5s")
	if commented.ID != comment.EventID || commented.Item != 1 || !strings.Contains(string(commented.Data), "Looking into it") {
		test.Errorf("comment event = %+v %s, want id %d", commented, commented.Data, comment.EventID)
	}
	viewed := issue("view", "acme/demo", "1")
	if len(viewed.Comments) != 1 || viewed.Comments[0].Body != "Looking into it" || viewed.CommentCount != 1 || viewed.Comments[0].Author.Agent != "e2e-agent" {
		test.Errorf("issue view = %+v", viewed)
	}

	edited := issue("edit", "acme/demo", "1", "--title", "Crash when starting", "--remove-label", "bug", "--add-assignee", "KROSF@github")
	if edited.Title != "Crash when starting" || len(edited.Labels) != 0 || fmt.Sprint(edited.Assignees) != "[KROSF@github e2e-agent]" {
		test.Errorf("issue edit = %+v", edited)
	}
	actions := runLyra(test, srv, token, "event", "list", "--repo", "acme/demo", "--limit", "3", "--jq", `[.[].action] | join(",")`).stdout
	if actions != "issue.assigned,issue.unlabeled,issue.edited\n" {
		test.Errorf("edit events %q", actions)
	}

	closed := issue("close", "acme/demo", "1")
	if closed.State != "closed" || closed.ClosedAt == nil || closed.EventID == 0 {
		test.Errorf("issue close = %+v", closed)
	}
	if again := issue("close", "acme/demo", "1"); again.EventID != 0 {
		test.Errorf("closing a closed issue recorded event %d", again.EventID)
	}
	if got := numbers(); got != "2\n" {
		test.Errorf("open issues after close %q", got)
	}
	if got := numbers("--state", "closed"); got != "1\n" {
		test.Errorf("closed issues %q", got)
	}
	if reopened := issue("reopen", "acme/demo", "1"); reopened.State != "open" || reopened.ClosedAt != nil {
		test.Errorf("issue reopen = %+v", reopened)
	}

	lyraJSON(test, srv, token, &label, "label", "create", "-R", "acme/demo", "docs")
	issue("edit", "acme/demo", "2", "--add-label", "docs")
	if result := runLyra(test, srv, token, "label", "delete", "-R", "acme/demo", "docs"); result.code != 0 {
		test.Fatalf("label delete: %s", result.stderr)
	}
	if labels := issue("view", "acme/demo", "2").Labels; len(labels) != 0 {
		test.Errorf("labels after deleting the label: %v", labels)
	}

	reader := createToken(test, srv, `{"name":"reader","scope":"read","repos":["acme/demo"]}`)
	if result := runLyra(test, srv, reader, "issue", "create", "-R", "acme/demo", "--title", "Nope"); result.code != 1 || !strings.Contains(result.stderr, "lacks write") {
		test.Errorf("read token issue create: exit %d stderr %s", result.code, result.stderr)
	}
	if result := runLyra(test, srv, reader, "issue", "list", "-R", "acme/demo", "--jq", "length"); result.stdout != "2\n" {
		test.Errorf("read token issue list %q %s", result.stdout, result.stderr)
	}

	sameOrigin := map[string]string{"Sec-Fetch-Site": "same-origin"}
	issues := srv.url + "/api/repos/acme/demo/issues"
	status, created := browserCall(test, http.MethodPost, issues, `{"title":"From the browser","body":"**bold** <script>alert(1)</script> [x](javascript:alert(1))"}`, sameOrigin)
	if status != http.StatusCreated || !strings.Contains(compactJSON(test, []byte(created)), `"number":3`) {
		test.Fatalf("UI create: HTTP %d %s", status, created)
	}
	for _, headers := range []map[string]string{{"Sec-Fetch-Site": "cross-site"}, {"Origin": "http://evil.example"}} {
		if status, _ := browserCall(test, http.MethodPost, issues, `{"title":"Forged"}`, headers); status != http.StatusForbidden {
			test.Errorf("cross-origin post with %v: HTTP %d, want 403", headers, status)
		}
	}
	if status, body := browserCall(test, http.MethodPost, issues+"/3/comments", `{"body":"From the *browser*"}`, sameOrigin); status != http.StatusCreated {
		test.Errorf("UI comment: HTTP %d %s", status, body)
	}
	lyraJSON(test, srv, token, &label, "label", "create", "-R", "acme/demo", "ui")
	if status, body := browserCall(test, http.MethodPatch, issues+"/3", `{"add_labels":["ui"],"add_assignees":["@me","claude"]}`, sameOrigin); status != http.StatusOK {
		test.Errorf("UI edit: HTTP %d %s", status, body)
	}
	if status, _ := browserCall(test, http.MethodPatch, issues+"/3", `{"add_labels":["missing"]}`, sameOrigin); status != http.StatusBadRequest {
		test.Errorf("UI edit with unknown label: HTTP %d, want 400", status)
	}
	if status, _ := browserCall(test, http.MethodPatch, issues+"/3", `{"state":"closed"}`, sameOrigin); status != http.StatusOK {
		test.Errorf("UI close: HTTP %d", status)
	}
	fromUI := issue("view", "acme/demo", "3")
	if fromUI.State != "closed" || fmt.Sprint(fromUI.Labels) != "[ui]" || fmt.Sprint(fromUI.Assignees) != "[claude tester@example.com]" || fromUI.Author.Via != "tailscale" || len(fromUI.Comments) != 1 {
		test.Errorf("issue changed from the UI = %+v", fromUI)
	}
	status, page := call(test, http.MethodGet, srv.url+"/api/repos/acme/demo/issues/3/view", tailnet(), "")
	var workspace struct {
		HTML     string `json:"html"`
		Comments []struct {
			HTML string `json:"html"`
		} `json:"comments"`
	}
	if err := json.Unmarshal(page, &workspace); err != nil || status != http.StatusOK || !strings.Contains(workspace.HTML, "<strong>bold</strong>") || len(workspace.Comments) != 1 || !strings.Contains(workspace.Comments[0].HTML, "<em>browser</em>") || strings.Contains(workspace.HTML, "<script") || strings.Contains(workspace.HTML, "javascript:") {
		test.Errorf("issue workspace: HTTP %d\n%s", status, page)
	}
	status, page = call(test, http.MethodGet, srv.url+"/api/repos/acme/demo/issues?state=closed", tailnet(), "")
	if status != http.StatusOK || !strings.Contains(string(page), "From the browser") {
		test.Errorf("closed issues page: HTTP %d", status)
	}

	if result := runLyra(test, srv, token, "repo", "delete", "acme/demo", "--yes"); result.code != 0 {
		test.Fatalf("repo delete: %s", result.stderr)
	}
	createRepo(test, srv, token, "acme/demo")
	if got := numbers("--state", "all"); got != "\n" {
		test.Errorf("issues after recreating the repo %q", got)
	}
	if recreated := issue("create", "acme/demo", "--title", "Fresh start"); recreated.Number != 1 || len(recreated.Labels) != 0 {
		test.Errorf("first issue in recreated repo = %+v", recreated)
	}
	var labels []store.Label
	lyraJSON(test, srv, token, &labels, "label", "list", "-R", "acme/demo")
	if len(labels) != 0 || slices.ContainsFunc(labels, func(label store.Label) bool { return label.Name == "bug" }) {
		test.Errorf("labels after recreating the repo: %+v", labels)
	}
}
