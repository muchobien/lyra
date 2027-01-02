package e2e

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/hkdf"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"math/big"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/muchobien/lyra/internal/store"
)

type pushedMessage struct {
	Title string `json:"title"`
	Body  string `json:"body"`
	URL   string `json:"url"`
	Tag   string `json:"tag"`
}

type pushService struct {
	*httptest.Server
	test      *testing.T
	private   *ecdh.PrivateKey
	auth      []byte
	publicKey string
	mutex     sync.Mutex
	status    map[string]int
	attempts  map[string]int
	received  map[string][]pushedMessage
}

func newPushService(test *testing.T) *pushService {
	test.Helper()
	private, err := ecdh.P256().GenerateKey(rand.Reader)
	if err != nil {
		test.Fatal(err)
	}
	service := &pushService{
		test: test, private: private, auth: make([]byte, 16),
		status: map[string]int{}, attempts: map[string]int{}, received: map[string][]pushedMessage{},
	}
	rand.Read(service.auth)
	service.Server = httptest.NewServer(service)
	test.Cleanup(service.Close)
	return service
}

func (service *pushService) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	service.mutex.Lock()
	defer service.mutex.Unlock()
	service.attempts[r.URL.Path]++
	if status := service.status[r.URL.Path]; status != 0 {
		http.Error(w, "refused by the test", status)
		return
	}
	record, _ := io.ReadAll(r.Body)
	message, err := service.open(record)
	if err == nil {
		err = service.verify(r)
	}
	if err != nil {
		service.test.Errorf("push to %s: %v", r.URL.Path, err)
	}
	service.received[r.URL.Path] = append(service.received[r.URL.Path], message)
	w.WriteHeader(http.StatusCreated)
}

func (service *pushService) open(record []byte) (pushedMessage, error) {
	var message pushedMessage
	if len(record) < 86 {
		return message, fmt.Errorf("%d bytes", len(record))
	}
	salt, senderKey, sealed := record[:16], record[21:86], record[86:]
	sender, err := ecdh.P256().NewPublicKey(senderKey)
	if err != nil {
		return message, err
	}
	shared, err := service.private.ECDH(sender)
	if err != nil {
		return message, err
	}
	info := "WebPush: info\x00" + string(service.private.PublicKey().Bytes()) + string(senderKey)
	secret, _ := hkdf.Key(sha256.New, shared, service.auth, info, 32)
	contentKey, _ := hkdf.Key(sha256.New, secret, salt, "Content-Encoding: aes128gcm\x00", 16)
	nonce, _ := hkdf.Key(sha256.New, secret, salt, "Content-Encoding: nonce\x00", 12)
	block, _ := aes.NewCipher(contentKey)
	aead, _ := cipher.NewGCM(block)
	plain, err := aead.Open(nil, nonce, sealed, nil)
	if err != nil {
		return message, err
	}
	return message, json.Unmarshal([]byte(strings.TrimRight(string(plain), "\x00")[:strings.LastIndexByte(string(plain), 2)]), &message)
}

func (service *pushService) verify(r *http.Request) error {
	credentials, found := strings.CutPrefix(r.Header.Get("Authorization"), "vapid t=")
	token, key, hasKey := strings.Cut(credentials, ", k=")
	parts := strings.Split(token, ".")
	if !found || !hasKey || key != service.publicKey || len(parts) != 3 {
		return fmt.Errorf("Authorization = %q", r.Header.Get("Authorization"))
	}
	encoded, _ := base64.RawURLEncoding.DecodeString(key)
	public, err := ecdsa.ParseUncompressedPublicKey(elliptic.P256(), encoded)
	if err != nil {
		return err
	}
	signature, _ := base64.RawURLEncoding.DecodeString(parts[2])
	digest := sha256.Sum256([]byte(parts[0] + "." + parts[1]))
	if len(signature) != 64 || !ecdsa.Verify(public, digest[:], new(big.Int).SetBytes(signature[:32]), new(big.Int).SetBytes(signature[32:])) {
		return fmt.Errorf("signature of %q doesn't match", token)
	}
	claims, _ := base64.RawURLEncoding.DecodeString(parts[1])
	if !strings.Contains(string(claims), `"aud":"`+service.URL+`"`) {
		return fmt.Errorf("claims = %s", claims)
	}
	if r.Header.Get("TTL") == "" || len(r.Header.Get("Topic")) != 32 {
		return fmt.Errorf("headers = %v", r.Header)
	}
	return nil
}

func (service *pushService) answer(path string, status int) {
	service.mutex.Lock()
	defer service.mutex.Unlock()
	service.status[path] = status
}

func (service *pushService) tried(path string) int {
	service.mutex.Lock()
	defer service.mutex.Unlock()
	return service.attempts[path]
}

func (service *pushService) messages(path string) []pushedMessage {
	service.mutex.Lock()
	defer service.mutex.Unlock()
	return slices.Clone(service.received[path])
}

func (service *pushService) register(srv server, path string, repos, events []string) (int, []byte) {
	service.test.Helper()
	encoded, _ := json.Marshal(map[string]any{
		"name": strings.Trim(path, "/"), "endpoint": service.URL + path, "repos": repos, "events": events,
		"p256dh": base64.RawURLEncoding.EncodeToString(service.private.PublicKey().Bytes()),
		"auth":   base64.RawURLEncoding.EncodeToString(service.auth),
	})
	return call(service.test, http.MethodPut, srv.url+"/api/push/devices", tailnet(), string(encoded))
}

func pushDevices(test *testing.T, srv server) map[string]store.PushDevice {
	test.Helper()
	status, body := call(test, http.MethodGet, srv.url+"/api/push/devices", tailnet(), "")
	var devices []store.PushDevice
	if status != http.StatusOK || json.Unmarshal(body, &devices) != nil {
		test.Fatalf("devices: HTTP %d, %s", status, body)
	}
	named := map[string]store.PushDevice{}
	for _, device := range devices {
		named[device.Name] = device
	}
	return named
}

func startPushServer(test *testing.T, service *pushService, address, data string, extra ...string) server {
	test.Helper()
	srv := startServerAt(test, address, data, "127.0.0.1", append(extra, "--job-stale-after", "2s", "--push-services", service.URL)...)
	status, body := call(test, http.MethodGet, srv.url+"/api/push/key", tailnet(), "")
	var key struct {
		PublicKey string `json:"public_key"`
	}
	if status != http.StatusOK || json.Unmarshal(body, &key) != nil {
		test.Fatalf("push key: HTTP %d, %s", status, body)
	}
	if service.publicKey != "" && service.publicKey != key.PublicKey {
		test.Errorf("the push key changed after a restart")
	}
	service.publicKey = key.PublicKey
	return srv
}

func TestNotifications(test *testing.T) {
	service := newPushService(test)
	srv := startPushServer(test, service, "127.0.0.1:"+freePort(test), filepath.Join(test.TempDir(), "data"))
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/inbox")
	createRepo(test, srv, token, "acme/other")
	lyraJSON(test, srv, token, &issueResult{}, "issue", "create", "-R", "acme/inbox", "--title", "Before any device", "--assignee", "vega")
	for path, events := range map[string][]string{"/phone": {"assigned", "stale", "finished"}, "/quiet": {"stale"}} {
		if status, body := service.register(srv, path, []string{"acme/inbox"}, events); status != http.StatusOK {
			test.Fatalf("register %s: HTTP %d, %s", path, status, body)
		}
	}

	run := func(machine string, args ...string) {
		test.Helper()
		if result := startLyraWith(test, srv, token, []string{"LYRA_MACHINE=" + machine}, args...)(); result.code != 0 {
			test.Fatalf("%v: %+v", args, result)
		}
	}
	run("mac", "issue", "create", "-R", "acme/other", "--title", "Another repository", "--assignee", "vega")
	run("mac", "issue", "create", "-R", "acme/inbox", "--title", "Nobody's")
	run("mac", "issue", "create", "-R", "acme/inbox", "--title", "Waits for a person", "--assignee", "vega")
	run("vega", "issue", "create", "-R", "acme/inbox", "--title", "Starts by itself", "--assignee", "mac")
	run("mac", "issue", "claim", "-R", "acme/inbox", "4", "--ttl", "5s")
	run("mac", "issue", "create", "-R", "acme/inbox", "--title", "Closed at once", "--assignee", "vega")
	run("vega", "issue", "close", "-R", "acme/inbox", "5")
	run("mac", "issue", "edit", "-R", "acme/inbox", "2", "--add-assignee", "mac")

	issue := func(title, body string, number int) pushedMessage {
		return pushedMessage{Title: title, Body: body, URL: fmt.Sprintf("/acme/inbox/issues/%d", number), Tag: fmt.Sprintf("acme/inbox#%d", number)}
	}
	want := []pushedMessage{
		issue("New task for vega", "Waits for a person", 3),
		issue("Started on mac", "Starts by itself", 4),
		issue("Task finished on vega", "Closed at once", 5),
		issue("New task for mac", "Nobody's", 2),
		issue("Task stopped on mac", "Starts by itself", 4),
	}
	eventually(test, "every notification", func() bool { return len(service.messages("/phone")) >= len(want) })
	if got := service.messages("/phone"); fmt.Sprint(got) != fmt.Sprint(want) {
		test.Errorf("phone got\n%v, want\n%v", got, want)
	}
	if got := service.messages("/quiet"); fmt.Sprint(got) != fmt.Sprint(want[4:]) {
		test.Errorf("quiet got %v, want %v", got, want[4:])
	}

	devices := pushDevices(test, srv)
	if device := devices["phone"]; device.SentAt == nil || device.Error != "" {
		test.Errorf("phone = %+v", device)
	}
	if status, body := call(test, http.MethodPost, fmt.Sprintf("%s/api/push/devices/%d/test", srv.url, devices["quiet"].ID), tailnet(), ""); status != http.StatusOK {
		test.Errorf("test notification: HTTP %d, %s", status, body)
	}
	if got := service.messages("/quiet"); got[len(got)-1].Title != "Notifications work" {
		test.Errorf("test notification = %+v", got)
	}
	if status, body := call(test, http.MethodDelete, fmt.Sprintf("%s/api/push/devices/%d", srv.url, devices["quiet"].ID), tailnet(), ""); status != http.StatusOK {
		test.Errorf("remove: HTTP %d, %s", status, body)
	}
	if left := pushDevices(test, srv); len(left) != 1 {
		test.Errorf("devices after removing one = %+v", left)
	}
}

func TestNotificationFailures(test *testing.T) {
	service := newPushService(test)
	address, data := "127.0.0.1:"+freePort(test), filepath.Join(test.TempDir(), "data")
	srv := startPushServer(test, service, address, data)
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/inbox")

	for body, problem := range map[string]string{
		`{"name":"x","endpoint":"http://127.0.0.1:1/x","p256dh":"","auth":"","repos":["acme/*"],"events":["stale"]}`:               "push service",
		`{"name":"x","endpoint":"` + service.URL + `/x","p256dh":"AAAA","auth":"","repos":["acme/*"],"events":["stale"]}`:          "p256dh",
		`{"name":"x","endpoint":"http://user@` + service.URL[7:] + `/x","p256dh":"","auth":"","repos":["a/*"],"events":["stale"]}`: "push service",
	} {
		if status, answer := call(test, http.MethodPut, srv.url+"/api/push/devices", tailnet(), body); status != http.StatusBadRequest || !strings.Contains(string(answer), problem) {
			test.Errorf("save %s: HTTP %d, %s", body, status, answer)
		}
	}
	if status, body := service.register(srv, "/x", []string{"acme"}, []string{"stale"}); status != http.StatusBadRequest {
		test.Errorf("repository without an owner: HTTP %d, %s", status, body)
	}
	limited := createToken(test, srv, `{"name":"limited","scope":"admin","repos":["acme/*"]}`)
	if status, _ := call(test, http.MethodGet, srv.url+"/api/push/devices", bearer(limited), ""); status != http.StatusForbidden {
		test.Errorf("restricted token: HTTP %d", status)
	}

	for path, status := range map[string]int{"/gone": http.StatusGone, "/refused": http.StatusForbidden, "/busy": http.StatusServiceUnavailable} {
		service.answer(path, status)
		if status, body := service.register(srv, path, []string{"acme/*"}, []string{"assigned"}); status != http.StatusOK {
			test.Fatalf("register %s: HTTP %d, %s", path, status, body)
		}
	}
	lyraJSON(test, srv, token, &issueResult{}, "issue", "create", "-R", "acme/inbox", "--title", "Through a restart", "--assignee", "vega")
	eventually(test, "a retry", func() bool { return service.tried("/busy") >= 2 && service.tried("/gone") >= 2 })
	devices := pushDevices(test, srv)
	if !strings.Contains(devices["gone"].Error, "no longer knows this device") {
		test.Errorf("a device refused once was removed: %+v", devices)
	}
	if service.tried("/refused") != 1 || !strings.Contains(devices["refused"].Error, "HTTP 403 refused by the test") || !strings.Contains(devices["busy"].Error, "HTTP 503") {
		test.Errorf("devices = %+v", devices)
	}

	if status, body := call(test, http.MethodPost, fmt.Sprintf("%s/api/push/devices/%d/test", srv.url, devices["gone"].ID), tailnet(), ""); status != http.StatusBadGateway {
		test.Errorf("test on an unknown device: HTTP %d, %s", status, body)
	}

	srv.stop()
	service.answer("/busy", 0)
	srv = startPushServer(test, service, address, data)
	eventually(test, "the notification after a restart", func() bool { return len(service.messages("/busy")) == 1 })
	eventually(test, "the removal of a device the push service doesn't know", func() bool {
		_, found := pushDevices(test, srv)["gone"]
		return !found
	})
	srv.stop()
	srv = startPushServer(test, service, address, data)
	time.Sleep(2 * time.Second)
	if got := service.messages("/busy"); len(got) != 1 || got[0].Body != "Through a restart" {
		test.Errorf("after two restarts = %+v", got)
	}

	srv.stop()
	if err := os.WriteFile(filepath.Join(data, "secrets_key"), []byte(strings.Repeat("ab", 32)), 0o600); err != nil {
		test.Fatal(err)
	}
	srv = startServerAt(test, address, data, "127.0.0.1", "--push-services", service.URL)
	if status, body := call(test, http.MethodGet, srv.url+"/api/push/key", tailnet(), ""); status != http.StatusConflict {
		test.Errorf("push key with another secrets key: HTTP %d, %s", status, body)
	}
	if len(pushDevices(test, srv)) != 2 {
		test.Errorf("devices with another secrets key = %+v", pushDevices(test, srv))
	}
}
