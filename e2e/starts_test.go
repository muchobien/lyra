package e2e

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"net/http"
	"path/filepath"
	"strings"
	"testing"

	"github.com/muchobien/lyra/internal/store"
)

const (
	userPresent  = 0x01
	userVerified = 0x04
	attestedKey  = 0x40
)

type softPasskey struct {
	private *ecdsa.PrivateKey
	id      []byte
	origin  string
	flags   byte
	counter uint32
}

func newSoftPasskey(test *testing.T, origin string) *softPasskey {
	test.Helper()
	private, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		test.Fatal(err)
	}
	passkey := &softPasskey{private: private, id: make([]byte, 16), origin: origin, flags: userPresent | userVerified}
	rand.Read(passkey.id)
	return passkey
}

func (passkey *softPasskey) authenticatorData(flags byte) []byte {
	host := sha256.Sum256([]byte("localhost"))
	passkey.counter++
	return binary.BigEndian.AppendUint32(append(host[:], flags), passkey.counter)
}

func (passkey *softPasskey) credential(kind, challenge string, response map[string]any) (json.RawMessage, []byte) {
	client, _ := json.Marshal(map[string]any{"type": kind, "challenge": challenge, "origin": passkey.origin, "crossOrigin": false})
	id := base64.RawURLEncoding.EncodeToString(passkey.id)
	response["clientDataJSON"] = base64.RawURLEncoding.EncodeToString(client)
	encoded, _ := json.Marshal(map[string]any{
		"id": id, "rawId": id, "type": "public-key", "response": response, "clientExtensionResults": map[string]any{},
	})
	return encoded, client
}

func (passkey *softPasskey) create(challenge string) json.RawMessage {
	public, _ := passkey.private.PublicKey.Bytes()
	data := passkey.authenticatorData(passkey.flags | attestedKey)
	data = append(data, make([]byte, 16)...)
	data = binary.BigEndian.AppendUint16(data, uint16(len(passkey.id)))
	data = append(data, passkey.id...)
	data = append(data, "\xa5\x01\x02\x03\x26\x20\x01\x21\x58\x20"...)
	data = append(data, public[1:33]...)
	data = append(data, "\x22\x58\x20"...)
	data = append(data, public[33:]...)
	attestation := append([]byte("\xa3\x63fmt\x64none\x67attStmt\xa0\x68authData\x58"), byte(len(data)))
	attestation = append(attestation, data...)
	credential, _ := passkey.credential("webauthn.create", challenge, map[string]any{
		"attestationObject": base64.RawURLEncoding.EncodeToString(attestation),
	})
	return credential
}

func (passkey *softPasskey) sign(challenge string) json.RawMessage {
	response := map[string]any{}
	data := passkey.authenticatorData(passkey.flags)
	_, client := passkey.credential("webauthn.get", challenge, response)
	clientHash := sha256.Sum256(client)
	digest := sha256.Sum256(append(data[:len(data):len(data)], clientHash[:]...))
	signature, _ := ecdsa.SignASN1(rand.Reader, passkey.private, digest[:])
	response["authenticatorData"] = base64.RawURLEncoding.EncodeToString(data)
	response["signature"] = base64.RawURLEncoding.EncodeToString(signature)
	credential, _ := passkey.credential("webauthn.get", challenge, response)
	return credential
}

type inboxServer struct {
	server
	test   *testing.T
	token  string
	origin string
}

func (srv inboxServer) post(want int, path string, payload any) string {
	srv.test.Helper()
	encoded, _ := json.Marshal(payload)
	status, body := call(srv.test, http.MethodPost, srv.origin+path, tailnet(), string(encoded))
	if status != want {
		srv.test.Fatalf("POST %s: HTTP %d, want %d: %s", path, status, want, body)
	}
	var options struct {
		PublicKey struct {
			Challenge        string `json:"challenge"`
			UserVerification string `json:"userVerification"`
		} `json:"public_key"`
	}
	json.Unmarshal(body, &options)
	if options.PublicKey.Challenge != "" {
		return options.PublicKey.Challenge
	}
	return string(body)
}

func (srv inboxServer) refuse(want int, path string, payload any, reason string) {
	srv.test.Helper()
	if body := srv.post(want, path, payload); !strings.Contains(body, reason) {
		srv.test.Errorf("POST %s: %s, want %q", path, body, reason)
	}
}

func (srv inboxServer) on(machine string, args ...string) cliResult {
	srv.test.Helper()
	args = append([]string{"issue", args[0], "-R", "acme/inbox"}, args[1:]...)
	return startLyraWith(srv.test, srv.server, srv.token, []string{"LYRA_MACHINE=" + machine}, args...)()
}

func (srv inboxServer) succeed(result cliResult) issueResult {
	srv.test.Helper()
	var issue issueResult
	if result.code != 0 || json.Unmarshal([]byte(result.stdout), &issue) != nil {
		srv.test.Fatalf("%+v", result)
	}
	return issue
}

func (srv inboxServer) refused(result cliResult, reason string) {
	srv.test.Helper()
	if result.code != 1 || !strings.Contains(result.stderr, reason) {
		srv.test.Errorf("want a refusal with %q: %+v", reason, result)
	}
}

func signed(credential json.RawMessage) map[string]any {
	return map[string]any{"credential": credential}
}

func terms(machine, title, body string) store.StartTerms {
	return store.StartTerms{Machine: machine, Title: title, Body: body}
}

func startIssuePath(number int64) string {
	return fmt.Sprintf("/api/repos/acme/inbox/issues/%d/start", number)
}

func newInboxServer(test *testing.T) (inboxServer, *pushService, string) {
	test.Helper()
	service := newPushService(test)
	data := filepath.Join(test.TempDir(), "data")
	running := startPushServer(test, service, "127.0.0.1:"+freePort(test), data)
	srv := inboxServer{
		server: running, test: test, token: adminToken(test, running),
		origin: strings.Replace(running.url, "127.0.0.1", "localhost", 1),
	}
	createRepo(test, running, srv.token, "acme/inbox")
	return srv, service, data
}

func TestPasskeys(test *testing.T) {
	srv, service, _ := newInboxServer(test)
	if status, body := service.register(srv.server, "/phone", []string{"acme/other"}, []string{"finished"}); status != http.StatusOK {
		test.Fatalf("register: HTTP %d, %s", status, body)
	}
	phone, laptop, thief := newSoftPasskey(test, srv.origin), newSoftPasskey(test, srv.origin), newSoftPasskey(test, srv.origin)

	srv.refuse(http.StatusConflict, "/api/passkeys/challenge", map[string]any{}, "add a passkey")
	early := srv.post(http.StatusOK, "/api/passkeys/options", map[string]any{})
	challenge := srv.post(http.StatusOK, "/api/passkeys/options", map[string]any{})
	phone.flags = userPresent
	srv.refuse(http.StatusForbidden, "/api/passkeys", map[string]any{"name": "phone", "credential": phone.create(challenge)}, "wasn't accepted")
	phone.flags |= userVerified
	challenge = srv.post(http.StatusOK, "/api/passkeys/options", map[string]any{})
	created := phone.create(challenge)
	srv.post(http.StatusCreated, "/api/passkeys", map[string]any{"name": "phone", "credential": created})
	srv.refuse(http.StatusForbidden, "/api/passkeys", map[string]any{"name": "again", "credential": created}, "already used")
	srv.refuse(http.StatusConflict, "/api/passkeys", map[string]any{"name": "thief", "credential": thief.create(early)}, "added first")
	eventually(test, "the new passkey is notified", func() bool { return len(service.messages("/phone")) == 1 })
	if message := service.messages("/phone")[0]; message.Title != "Passkey added" || message.URL != "/settings?section=passkeys" {
		test.Errorf("notification = %+v", message)
	}

	srv.refuse(http.StatusForbidden, "/api/passkeys/options", map[string]any{}, "needs the signature")
	challenge = srv.post(http.StatusOK, "/api/passkeys/challenge", map[string]any{})
	srv.refuse(http.StatusForbidden, "/api/passkeys/options", signed(thief.sign(challenge)), "wasn't accepted")
	challenge = srv.post(http.StatusOK, "/api/passkeys/challenge", map[string]any{"remove": 1})
	srv.refuse(http.StatusForbidden, "/api/passkeys/options", signed(phone.sign(challenge)), "for something else")
	challenge = srv.post(http.StatusOK, "/api/passkeys/challenge", map[string]any{})
	challenge = srv.post(http.StatusOK, "/api/passkeys/options", signed(phone.sign(challenge)))
	srv.post(http.StatusCreated, "/api/passkeys", map[string]any{"name": "laptop", "credential": laptop.create(challenge)})

	challenge = srv.post(http.StatusOK, "/api/passkeys/challenge", map[string]any{})
	srv.refuse(http.StatusForbidden, "/api/passkeys/1/remove", signed(laptop.sign(challenge)), "for something else")
	challenge = srv.post(http.StatusOK, "/api/passkeys/challenge", map[string]any{"remove": 1})
	srv.post(http.StatusOK, "/api/passkeys/1/remove", signed(laptop.sign(challenge)))
	challenge = srv.post(http.StatusOK, "/api/passkeys/challenge", map[string]any{})
	srv.refuse(http.StatusForbidden, "/api/passkeys/options", signed(phone.sign(challenge)), "wasn't accepted")

	status, body := call(test, http.MethodGet, srv.url+"/api/passkeys", tailnet(), "")
	var passkeys []store.Passkey
	if status != http.StatusOK || json.Unmarshal(body, &passkeys) != nil || len(passkeys) != 1 || passkeys[0].Name != "laptop" || passkeys[0].UsedAt == nil {
		test.Errorf("passkeys: HTTP %d, %s", status, body)
	}
	writer := map[string]string{"Authorization": "Bearer " + createToken(test, srv.server, `{"name":"writer","scope":"write"}`)}
	for method, path := range map[string]string{http.MethodGet: "/api/passkeys", http.MethodPost: "/api/passkeys/options"} {
		if status, body := call(test, method, srv.url+path, writer, "{}"); status != http.StatusForbidden {
			test.Errorf("%s %s with a write token: HTTP %d, %s", method, path, status, body)
		}
	}
}

func TestStartRequests(test *testing.T) {
	srv, service, data := newInboxServer(test)
	if status, body := service.register(srv.server, "/phone", []string{"acme/inbox"}, []string{"stale"}); status != http.StatusOK {
		test.Fatalf("register: HTTP %d, %s", status, body)
	}
	for _, machine := range []string{"mac", "vega"} {
		srv.succeed(srv.on(machine, "create", "--title", "Hello from "+machine))
	}
	create := func(title string, assignees ...string) int64 {
		test.Helper()
		args := []string{"create", "--title", title, "--body", "Do it"}
		for _, assignee := range assignees {
			args = append(args, "--assignee", assignee)
		}
		return srv.succeed(srv.on("mac", args...)).Number
	}
	first := create("First", "vega", "someone")
	second := create("Second", "vega")

	srv.refuse(http.StatusConflict, startIssuePath(first)+"/challenge", terms("vega", "First", "Do it"), "add a passkey")
	passkey := newSoftPasskey(test, srv.origin)
	challenge := srv.post(http.StatusOK, "/api/passkeys/options", map[string]any{})
	srv.post(http.StatusCreated, "/api/passkeys", map[string]any{"name": "phone", "credential": passkey.create(challenge)})

	ask := func(number int64, title string) string {
		test.Helper()
		return srv.post(http.StatusOK, startIssuePath(number)+"/challenge", terms("vega", title, "Do it"))
	}
	start := func(number int64, title string) int64 {
		test.Helper()
		var issue issueResult
		body := srv.post(http.StatusCreated, startIssuePath(number), signed(passkey.sign(ask(number, title))))
		if err := json.Unmarshal([]byte(body), &issue); err != nil || issue.Start == nil || issue.Start.State != "waiting" || issue.Start.Machine != "vega" {
			test.Fatalf("start = %s", body)
		}
		return issue.Start.ID
	}

	if status, body := call(test, http.MethodPost, srv.origin+startIssuePath(first), tailnet(), "{}"); status != http.StatusUnprocessableEntity && status != http.StatusBadRequest {
		test.Errorf("start without a signature: HTTP %d, %s", status, body)
	}
	srv.refuse(http.StatusBadRequest, startIssuePath(first), signed(json.RawMessage(`{}`)), "isn't a passkey signature")
	srv.refuse(http.StatusForbidden, startIssuePath(first), signed(passkey.sign("bm90LWEtcmVhbC1jaGFsbGVuZ2UtYXQtYWxs")), "already used")
	srv.refuse(http.StatusForbidden, startIssuePath(second), signed(passkey.sign(ask(first, "First"))), "for something else")
	passkey.flags = userPresent
	srv.refuse(http.StatusForbidden, startIssuePath(first), signed(passkey.sign(ask(first, "First"))), "wasn't accepted")
	passkey.flags |= userVerified
	passkey.origin = "http://evil.localhost"
	srv.refuse(http.StatusForbidden, startIssuePath(first), signed(passkey.sign(ask(first, "First"))), "wasn't accepted")
	passkey.origin = srv.origin
	srv.refuse(http.StatusConflict, startIssuePath(first)+"/challenge", terms("vega", "First", "Something else"), "changed after it was read")
	srv.refuse(http.StatusConflict, startIssuePath(first)+"/challenge", terms("mac", "First", "Do it"), "changed after it was read")
	if issue := srv.succeed(srv.on("mac", "view", fmt.Sprint(first))); issue.Start != nil {
		test.Fatalf("a refused start left %+v", issue.Start)
	}

	signature := passkey.sign(ask(first, "First"))
	srv.post(http.StatusCreated, startIssuePath(first), signed(signature))
	srv.refuse(http.StatusForbidden, startIssuePath(first), signed(signature), "already used")
	var event store.Event
	lyraJSON(test, srv.server, srv.token, &event, "issue", "wait", "-R", "acme/inbox", fmt.Sprint(first), "--since", "0", "--for", "start_requested", "--timeout", "5s")
	var requested struct {
		Start   int64  `json:"start"`
		Machine string `json:"machine"`
	}
	if err := json.Unmarshal(event.Data, &requested); err != nil || requested.Start == 0 || requested.Machine != "vega" {
		test.Fatalf("start_requested = %s", event.Data)
	}
	id := fmt.Sprint(requested.Start)
	srv.refused(srv.on("mac", "claim", fmt.Sprint(first), "--start", id), "is for vega")
	srv.refused(srv.on("vega", "claim", fmt.Sprint(second), "--start", id), "no longer waiting")
	watchers := []func() cliResult{}
	for range 2 {
		watchers = append(watchers, startLyraWith(test, srv.server, srv.token, []string{"LYRA_MACHINE=vega"}, "issue", "claim", "-R", "acme/inbox", fmt.Sprint(first), "--start", id))
	}
	winners := 0
	for _, wait := range watchers {
		if result := wait(); result.code == 0 {
			winners++
			if claimed := srv.succeed(result); claimed.Body != "Do it" || claimed.Claim == nil || claimed.Start != nil {
				test.Errorf("claimed = %+v", claimed)
			}
		} else {
			srv.refused(result, "is claimed by")
		}
	}
	if winners != 1 {
		test.Errorf("%d of 2 watchers won, want 1", winners)
	}
	srv.refuse(http.StatusConflict, startIssuePath(first)+"/challenge", terms("vega", "First", "Do it"), "is claimed by")
	failed := srv.succeed(srv.on("vega", "release", fmt.Sprint(first), "--reason", "no checkout of acme/app"))
	if failed.Claim != nil || failed.Start == nil || failed.Start.State != "failed" || failed.Start.Reason != "no checkout of acme/app" {
		test.Errorf("failed start = %+v", failed.Start)
	}
	srv.refused(srv.on("vega", "claim", fmt.Sprint(first), "--start", id), "no longer waiting")
	eventually(test, "the failed start is notified", func() bool { return len(service.messages("/phone")) == 2 })
	if message := service.messages("/phone")[1]; message.Title != "Couldn't start on vega" || message.Body != "First" {
		test.Errorf("notification = %+v", message)
	}

	for name, edit := range map[string][]string{
		"title": {"--title", "Second!"}, "body": {"--body", "Do something else"}, "assignee": {"--add-assignee", "someone"},
	} {
		started := start(second, "Second")
		srv.succeed(srv.on("mac", append([]string{"edit", fmt.Sprint(second)}, edit...)...))
		srv.refused(srv.on("vega", "claim", fmt.Sprint(second), "--start", fmt.Sprint(started)), "no longer waiting")
		if issue := srv.succeed(srv.on("mac", "view", fmt.Sprint(second))); issue.Start != nil {
			test.Errorf("start after editing the %s = %+v", name, issue.Start)
		}
		srv.succeed(srv.on("mac", "edit", fmt.Sprint(second), "--title", "Second", "--body", "Do it"))
	}
	challenge = ask(second, "Second")
	srv.succeed(srv.on("mac", "edit", fmt.Sprint(second), "--body", "Do something else"))
	srv.refuse(http.StatusConflict, startIssuePath(second), signed(passkey.sign(challenge)), "changed after it was read")
	srv.succeed(srv.on("mac", "edit", fmt.Sprint(second), "--body", "Do it"))

	replaced := start(second, "Second")
	current := start(second, "Second")
	srv.refused(srv.on("vega", "claim", fmt.Sprint(second), "--start", fmt.Sprint(replaced)), "no longer waiting")
	db, err := sql.Open("sqlite", "file:"+filepath.Join(data, "lyra.db")+"?_pragma=busy_timeout(5000)")
	if err != nil {
		test.Fatal(err)
	}
	defer db.Close()
	if _, err := db.Exec("UPDATE item_starts SET expires_at = created_at"); err != nil {
		test.Fatal(err)
	}
	srv.refused(srv.on("vega", "claim", fmt.Sprint(second), "--start", fmt.Sprint(current)), "no longer waiting")
	if issue := srv.succeed(srv.on("mac", "view", fmt.Sprint(second))); issue.Start == nil || issue.Start.State != "expired" {
		test.Errorf("expired start = %+v", issue.Start)
	}

	both, nobody := create("Both", "mac", "vega"), create("Nobody", "someone")
	srv.refuse(http.StatusConflict, startIssuePath(both)+"/challenge", terms("vega", "Both", "Do it"), "exactly one machine")
	srv.refuse(http.StatusConflict, startIssuePath(nobody)+"/challenge", terms("someone", "Nobody", "Do it"), "exactly one machine")
	started := start(second, "Second")
	srv.succeed(srv.on("mac", "close", fmt.Sprint(second)))
	srv.refuse(http.StatusConflict, startIssuePath(second)+"/challenge", terms("vega", "Second", "Do it"), "is closed")
	srv.succeed(srv.on("mac", "reopen", fmt.Sprint(second)))
	srv.refused(srv.on("vega", "claim", fmt.Sprint(second), "--start", fmt.Sprint(started)), "no longer waiting")
}
