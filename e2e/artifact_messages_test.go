package e2e

import (
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"path/filepath"
	"strings"
	"testing"

	"github.com/muchobien/lyra/internal/store"
)

type artifactMessages struct {
	inboxServer
	passkey *softPasskey
}

func newArtifactMessages(test *testing.T) artifactMessages {
	test.Helper()
	running, _ := startArtifactsServer(test)
	srv := inboxServer{
		server: running, test: test, token: adminToken(test, running),
		origin: strings.Replace(running.url, "127.0.0.1", "localhost", 1),
	}
	return artifactMessages{inboxServer: srv, passkey: newSoftPasskey(test, srv.origin)}
}

func (srv artifactMessages) addPasskey() {
	srv.test.Helper()
	challenge := srv.post(http.StatusOK, "/api/passkeys/options", map[string]any{})
	srv.post(http.StatusCreated, "/api/passkeys", map[string]any{"name": "phone", "credential": srv.passkey.create(challenge)})
}

func (srv artifactMessages) publishFrom(machine, chat string, args ...string) artifactJSON {
	srv.test.Helper()
	page := srv.test.TempDir()
	writeFiles(srv.test, page, map[string]string{"index.html": "page"})
	env := []string{"LYRA_MACHINE=" + machine, "LYRA_CHAT=" + chat, "ORCA_AGENT_SESSION_ID=", "XDG_CONFIG_HOME=" + srv.test.TempDir()}
	args = append([]string{"artifact", "publish", page, "--title", "Plan"}, args...)
	result := startLyraWith(srv.test, srv.server, srv.token, env, args...)()
	var published artifactJSON
	if result.code != 0 || json.Unmarshal([]byte(result.stdout), &published) != nil {
		srv.test.Fatalf("%+v", result)
	}
	return published
}

func (srv artifactMessages) comments(id string) []store.ArtifactComment {
	srv.test.Helper()
	status, body := call(srv.test, http.MethodGet, srv.url+"/api/artifacts/"+id+"/comments", tailnet(), "")
	var comments []store.ArtifactComment
	if status != http.StatusOK || json.Unmarshal(body, &comments) != nil {
		srv.test.Fatalf("comments: HTTP %d, %s", status, body)
	}
	return comments
}

func (srv artifactMessages) send(id string, terms store.ArtifactMessageTerms) store.ArtifactComment {
	srv.test.Helper()
	path := messagePath(id)
	signature := signed(srv.passkey.sign(srv.post(http.StatusOK, path+"/challenge", terms)))
	var sent store.ArtifactComment
	body := srv.post(http.StatusCreated, path, signature)
	if err := json.Unmarshal([]byte(body), &sent); err != nil || sent.Message == nil || sent.Message.State != "waiting" {
		srv.test.Fatalf("sent = %s", body)
	}
	srv.refuse(http.StatusForbidden, path, signature, "already used")
	return sent
}

func (srv artifactMessages) answer(want int, id, machine string, message int64, reason, contains string) {
	srv.test.Helper()
	headers := bearer(srv.token)
	headers["Lyra-Machine"] = machine
	encoded, _ := json.Marshal(map[string]any{"id": message, "reason": reason})
	status, body := call(srv.test, http.MethodPut, srv.url+messagePath(id), headers, string(encoded))
	if status != want || !strings.Contains(string(body), contains) {
		srv.test.Errorf("answer from %s: HTTP %d, %s, want %d with %q", machine, status, body, want, contains)
	}
}

func messagePath(id string) string {
	return "/api/artifacts/" + id + "/message"
}

func newComment(chat, text string) store.ArtifactMessageTerms {
	return store.ArtifactMessageTerms{Chat: chat, Body: text, Version: 1}
}

func TestArtifactMessages(test *testing.T) {
	srv := newArtifactMessages(test)
	id := srv.publishFrom("vega", "chat-1").ID
	path := messagePath(id)
	srv.refuse(http.StatusConflict, path+"/challenge", newComment("chat-1", "Hello"), "add a passkey")
	srv.addPasskey()
	srv.publishFrom("vega", "chat-1", "--id", id)

	sent := srv.send(id, newComment("chat-1", "The total is <wrong>"))
	if sent.Version != 1 || sent.Body != "The total is <wrong>" || sent.Author.Agent != "" || sent.Message.Machine != "vega" || sent.Message.Chat != "chat-1" {
		test.Errorf("sent = %+v, %+v", sent, sent.Message)
	}
	srv.refuse(http.StatusConflict, path+"/challenge", newComment("chat-1", "Another"), "still waiting for vega")
	srv.answer(http.StatusConflict, id, "mac", sent.Message.ID, "", "is for vega")
	srv.answer(http.StatusConflict, id, "vega", sent.Message.ID, "Too early", "no longer sent")
	srv.answer(http.StatusOK, id, "vega", sent.Message.ID, "", `"state": "sent"`)
	srv.answer(http.StatusConflict, id, "vega", sent.Message.ID, "", "no longer waiting")
	srv.answer(http.StatusConflict, id, "mac", sent.Message.ID, "No", "is for vega")
	srv.answer(http.StatusOK, id, "vega", sent.Message.ID, "the chat is gone", `"reason": "the chat is gone"`)

	again := srv.send(id, store.ArtifactMessageTerms{Chat: "chat-1", Comment: sent.ID})
	if again.ID != sent.ID || again.Message.ID == sent.Message.ID || again.Message.Reason != "" {
		test.Errorf("sent again = %+v, %+v", again, again.Message)
	}
	srv.answer(http.StatusConflict, id, "vega", sent.Message.ID, "", "no longer waiting")
	db := openDatabase(test, srv.server)
	defer db.Close()
	if _, err := db.Exec("UPDATE artifact_messages SET expires_at = created_at"); err != nil {
		test.Fatal(err)
	}
	srv.answer(http.StatusConflict, id, "vega", again.Message.ID, "", "no longer waiting")
	if listed := srv.comments(id); len(listed) != 1 || listed[0].Message == nil || listed[0].Message.State != "expired" {
		test.Errorf("comments = %+v", listed)
	}
	second := srv.send(id, newComment("chat-1", "After it expired"))
	if listed := srv.comments(id); len(listed) != 2 || listed[0].Message.State != "expired" || listed[1].ID != second.ID || listed[1].Message.State != "waiting" {
		test.Errorf("comments = %+v", listed)
	}

	var events []struct {
		Action string `json:"action"`
		Data   struct {
			Artifact string `json:"artifact"`
			Body     string `json:"body"`
			Comment  int64  `json:"comment"`
			Machine  string `json:"machine"`
			Reason   string `json:"reason"`
			Title    string `json:"title"`
		} `json:"data"`
	}
	lyraJSON(test, srv.server, srv.token, &events, "event", "list", "--limit", "20")
	recorded := map[string]int{}
	for _, event := range events {
		recorded[event.Action]++
		data := event.Data
		if !strings.HasPrefix(event.Action, "artifact.message_") {
			continue
		}
		if data.Artifact != id || data.Machine != "vega" || data.Title != "Plan" || data.Comment == 0 ||
			(event.Action == "artifact.message_requested") != (data.Body != "") ||
			(event.Action == "artifact.message_failed") != (data.Reason != "") {
			test.Errorf("event = %+v", event)
		}
	}
	for action, want := range map[string]int{
		"artifact.commented": 2, "artifact.message_requested": 3, "artifact.message_sent": 1, "artifact.message_failed": 1,
	} {
		if recorded[action] != want {
			test.Errorf("%d events %s, want %d", recorded[action], action, want)
		}
	}

	if result := runLyra(test, srv.server, srv.token, "artifact", "delete", id, "--yes"); result.code != 0 {
		test.Fatalf("delete: %s", result.stderr)
	}
	srv.answer(http.StatusNotFound, id, "vega", second.Message.ID, "", "not found")
	var left int
	if err := db.QueryRow("SELECT COUNT(*) FROM artifact_messages").Scan(&left); err != nil || left != 0 {
		test.Errorf("%d messages left after deleting their artifact, %v", left, err)
	}
}

func TestArtifactMessageRefusals(test *testing.T) {
	srv := newArtifactMessages(test)
	srv.addPasskey()
	id, other := srv.publishFrom("vega", "chat-1").ID, srv.publishFrom("vega", "chat-1").ID
	path := messagePath(id)
	for _, from := range [][2]string{{"vega", ""}, {"", "chat-1"}} {
		unknown := srv.publishFrom(from[0], from[1]).ID
		srv.refuse(http.StatusConflict, messagePath(unknown)+"/challenge", newComment("chat-1", "Hello"), "no chat published")
	}

	var byAgent artifactCommentJSON
	lyraJSON(test, srv.server, srv.token, &byAgent, "artifact", "comment", id, "--body", "From an agent")
	var bySomeone artifactCommentJSON
	body := srv.post(http.StatusCreated, "/api/artifacts/"+id+"/comments", map[string]any{"body": "From someone else"})
	if err := json.Unmarshal([]byte(body), &bySomeone); err != nil {
		test.Fatal(err)
	}
	db := openDatabase(test, srv.server)
	defer db.Close()
	if _, err := db.Exec("UPDATE artifact_comments SET user = 'someone@example.com' WHERE id = ?", bySomeone.ID); err != nil {
		test.Fatal(err)
	}
	for _, check := range []struct {
		want   int
		reason string
		terms  store.ArtifactMessageTerms
	}{
		{http.StatusConflict, "another chat published", newComment("chat-2", "Hello")},
		{http.StatusConflict, "send a body with its version", newComment("chat-1", " \n")},
		{http.StatusConflict, "send a body with its version", store.ArtifactMessageTerms{Chat: "chat-1", Body: "Hello"}},
		{http.StatusConflict, "send a body with its version", store.ArtifactMessageTerms{Chat: "chat-1", Body: "Hello", Version: 1, Comment: byAgent.ID}},
		{http.StatusConflict, "isn't one you wrote", store.ArtifactMessageTerms{Chat: "chat-1", Comment: byAgent.ID}},
		{http.StatusConflict, "isn't one you wrote", store.ArtifactMessageTerms{Chat: "chat-1", Comment: bySomeone.ID}},
		{http.StatusNotFound, "not found", store.ArtifactMessageTerms{Chat: "chat-1", Comment: 99}},
		{http.StatusNotFound, "not found", store.ArtifactMessageTerms{Chat: "chat-1", Body: "Hello", Version: 2}},
		{http.StatusUnprocessableEntity, "", newComment("chat-1", strings.Repeat("x", 10_001))},
	} {
		srv.refuse(check.want, path+"/challenge", check.terms, check.reason)
	}

	ask := func(text string) string {
		test.Helper()
		return srv.post(http.StatusOK, path+"/challenge", newComment("chat-1", text))
	}
	if status, body := call(test, http.MethodPost, srv.origin+path, tailnet(), `{"chat":"chat-1","body":"Hello","version":1}`); status != http.StatusUnprocessableEntity {
		test.Errorf("a comment without a signature: HTTP %d, %s", status, body)
	}
	srv.refuse(http.StatusForbidden, path, signed(newSoftPasskey(test, srv.origin).sign(ask("Hello"))), "wasn't accepted")
	srv.refuse(http.StatusForbidden, messagePath(other), signed(srv.passkey.sign(ask("Hello"))), "for something else")
	changed := signed(srv.passkey.sign(ask("Hello")))
	changed["body"] = "Something else"
	srv.refuse(http.StatusUnprocessableEntity, path, changed, "unexpected property")
	reader := bearer(createToken(test, srv.server, `{"name":"reader","scope":"read"}`))
	for _, target := range []string{path, path + "/challenge"} {
		payload := `{"chat":"chat-1","body":"Hello","version":1}`
		if target == path {
			payload = `{"credential":{}}`
		}
		if status, body := call(test, http.MethodPost, srv.origin+target, reader, payload); status != http.StatusForbidden {
			test.Errorf("POST %s with a read token: HTTP %d, %s", target, status, body)
		}
	}

	early := signed(srv.passkey.sign(ask("Before the other chat")))
	srv.publishFrom("mac", "chat-2", "--id", id)
	srv.refuse(http.StatusConflict, path, early, "another chat published")
	if listed := srv.comments(id); len(listed) != 2 || listed[0].Message != nil || listed[1].Message != nil {
		test.Errorf("comments after the refusals = %+v", listed)
	}
	if sent := srv.send(id, newComment("chat-2", "About the first")); sent.Version != 1 || sent.Message.Machine != "mac" {
		test.Errorf("sent = %+v, %+v", sent, sent.Message)
	}
}

func TestArtifactMessageNotifications(test *testing.T) {
	service := newPushService(test)
	pages := freeAddress(test)
	_, port, _ := net.SplitHostPort(pages)
	running := startPushServer(test, service, freeAddress(test), filepath.Join(test.TempDir(), "data"),
		"--artifacts-listen", pages, "--artifacts-url", "http://artifacts.test:"+port)
	srv := inboxServer{
		server: running, test: test, token: adminToken(test, running),
		origin: strings.Replace(running.url, "127.0.0.1", "localhost", 1),
	}
	messages := artifactMessages{inboxServer: srv, passkey: newSoftPasskey(test, srv.origin)}
	for _, path := range []string{"/phone", "/other"} {
		if status, body := service.register(running, path, []string{"acme/elsewhere"}, []string{"stale"}); status != http.StatusOK {
			test.Fatalf("register: HTTP %d, %s", status, body)
		}
	}
	db := openDatabase(test, running)
	defer db.Close()
	if _, err := db.Exec("UPDATE push_devices SET user = 'someone@example.com' WHERE name = 'other'"); err != nil {
		test.Fatal(err)
	}

	messages.addPasskey()
	id := messages.publishFrom("vega", "author").ID
	reply := func(machine, chat, text string) {
		test.Helper()
		env := []string{"LYRA_MACHINE=" + machine, "LYRA_CHAT=" + chat, "ORCA_AGENT_SESSION_ID="}
		if result := startLyraWith(test, running, srv.token, env, "artifact", "comment", id, "--body", text)(); result.code != 0 {
			test.Fatalf("%+v", result)
		}
	}
	want := []pushedMessage{{
		Title: "Passkey added", Body: "If it wasn't you, remove it in Settings", URL: "/settings?section=passkeys", Tag: "passkey",
	}}
	eventually(test, "the new passkey is notified", func() bool { return len(service.messages("/phone")) == 1 })
	expect := func(title string) {
		test.Helper()
		want = append(want, pushedMessage{Title: title, Body: "Plan", URL: "/artifacts/" + id, Tag: "artifact " + id})
		eventually(test, title, func() bool { return len(service.messages("/phone")) >= len(want) })
	}

	reply("vega", "author", "Before any was sent")
	sent := messages.send(id, newComment("author", "First"))
	reply("vega", "author", "While it waits")
	messages.answer(http.StatusOK, id, "vega", sent.Message.ID, "", "")
	reply("vega", "another", "From another chat")
	reply("mac", "author", "From another machine")
	messages.publishFrom("vega", "author", "--id", id)
	expect("New version from vega")
	reply("vega", "author", "The version is there")

	again := messages.send(id, store.ArtifactMessageTerms{Chat: "author", Comment: sent.ID})
	messages.answer(http.StatusOK, id, "vega", again.Message.ID, "", "")
	reply("vega", "author", "Done again")
	expect("Reply from vega")
	messages.publishFrom("vega", "author", "--id", id)

	failed := messages.send(id, newComment("author", "Third"))
	messages.answer(http.StatusOK, id, "vega", failed.Message.ID, "", "")
	messages.answer(http.StatusOK, id, "vega", failed.Message.ID, "the chat is gone", "")
	expect("Couldn't send a comment to vega")
	reply("vega", "author", "After it failed")

	last := messages.send(id, newComment("author", "Fourth"))
	messages.answer(http.StatusOK, id, "vega", last.Message.ID, "", "")
	reply("vega", "author", "To the fourth")
	expect("Reply from vega")
	if got := service.messages("/phone"); fmt.Sprint(got) != fmt.Sprint(want) {
		test.Errorf("notifications = %+v, want %+v", got, want)
	}
	if got := service.messages("/other"); len(got) != 0 {
		test.Errorf("notifications for another login = %+v", got)
	}
}
