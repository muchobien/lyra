package e2e

import (
	"bufio"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/url"
	"strings"
	"testing"
	"time"
)

func pageCall(test *testing.T, srv server, target, method, path, body string, headers map[string]string) (int, string) {
	test.Helper()
	request := pageRequest(test, srv, target, method, path, body)
	for name, value := range headers {
		request.Header.Set(name, value)
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		test.Fatal(err)
	}
	defer response.Body.Close()
	content, err := io.ReadAll(response.Body)
	if err != nil {
		test.Fatal(err)
	}
	return response.StatusCode, string(content)
}

func pageRequest(test *testing.T, srv server, target, method, path, body string) *http.Request {
	test.Helper()
	parsed, err := url.Parse(target)
	if err != nil {
		test.Fatal(err)
	}
	request, err := http.NewRequest(method, "http://127.0.0.1:"+parsed.Port()+path, strings.NewReader(body))
	if err != nil {
		test.Fatal(err)
	}
	request.Host = parsed.Host
	return request
}

func openPageEvents(test *testing.T, srv server, target string) (next func() string, stop func()) {
	test.Helper()
	ctx, cancel := context.WithTimeout(test.Context(), 20*time.Second)
	response, err := http.DefaultClient.Do(pageRequest(test, srv, target, http.MethodGet, "/_/events", "").WithContext(ctx))
	if err != nil {
		cancel()
		test.Fatal(err)
	}
	if response.StatusCode != http.StatusOK || response.Header.Get("Content-Type") != "text/event-stream" {
		cancel()
		test.Fatalf("events = %d %v", response.StatusCode, response.Header)
	}
	lines := bufio.NewScanner(response.Body)
	return func() string {
			test.Helper()
			event := ""
			for lines.Scan() {
				if name, found := strings.CutPrefix(lines.Text(), "event: "); found {
					event = name
				}
				if data, found := strings.CutPrefix(lines.Text(), "data: "); found {
					return event + " " + data
				}
			}
			return "closed"
		}, func() {
			cancel()
			response.Body.Close()
		}
}

func TestArtifactPageDatabase(test *testing.T) {
	srv, _ := startArtifactsServer(test)
	token := adminToken(test, srv)
	artifact := publishPage(test, srv, token, "--database")
	page := func(method, path, body string) (int, string) {
		test.Helper()
		return pageCall(test, srv, artifact.URL, method, "/_/db"+path, body, tailnet())
	}

	status, body := page(http.MethodPut, "/tasks/dns", `{"data":{"title":"Move","done":false},"revision":0}`)
	if status != http.StatusOK || strings.Contains(body, "writer") || strings.Contains(body, login) {
		test.Fatalf("write = %d %s", status, body)
	}
	var stored struct {
		documentJSON
		Writer struct {
			User string `json:"user"`
			Via  string `json:"via"`
		} `json:"writer"`
	}
	lyraJSON(test, srv, token, &stored, "artifact", "data", "get", artifact.ID, "tasks", "dns")
	if compactJSON(test, stored.Data) != `{"done":false,"title":"Move"}` || stored.Writer.User != "anonymous" || stored.Writer.Via != "page" {
		test.Errorf("stored = %+v %s", stored, stored.Data)
	}
	lyraJSON(test, srv, token, &stored, "artifact", "data", "set", artifact.ID, "tasks", "dns", "--merge", "--body", `{"done":true}`)
	var read documentJSON
	if status, body = page(http.MethodGet, "/tasks/dns", ""); status != http.StatusOK || strings.Contains(body, "e2e-") {
		test.Errorf("read = %d %s", status, body)
	}
	if err := json.Unmarshal([]byte(body), &read); err != nil || compactJSON(test, read.Data) != `{"done":true,"title":"Move"}` {
		test.Errorf("read = %s %v", body, err)
	}

	for _, check := range []struct {
		method, path, body string
		status             int
	}{
		{http.MethodPut, "/tasks/dns", `{"data":{},"revision":1}`, 409},
		{http.MethodPatch, "/tasks/dns", `{"data":{"note":"x"},"revision":2}`, 200},
		{http.MethodPatch, "/tasks/missing", `{"data":{}}`, 404},
		{http.MethodGet, "/tasks/missing", "", 404},
		{http.MethodDelete, "/tasks/missing", "", 404},
		{http.MethodPut, "/tasks/a.b", `{"data":{}}`, 400},
		{http.MethodPut, "/tasks/dns", `{"data":null}`, 400},
		{http.MethodPut, "/tasks/dns", `{"data":[]}`, 400},
		{http.MethodPut, "/tasks/dns", `{"data":{},"other":1}`, 400},
		{http.MethodPut, "/tasks/dns", `{"data":{"text":"` + strings.Repeat("x", 300<<10) + `"}}`, 400},
		{http.MethodPut, "/tasks/dns", `{"data":{"text":"` + strings.Repeat("x", 2<<20) + `"}}`, 400},
		{http.MethodPost, "/tasks/dns", `{"data":{}}`, 405},
		{http.MethodGet, "?collection=tasks", "", 200},
		{http.MethodDelete, "/tasks/dns", "", 200},
	} {
		if status, body := page(check.method, check.path, check.body); status != check.status {
			test.Errorf("%s %s = %d %.200s, want %d", check.method, check.path, status, body, check.status)
		}
	}
	if status, body := page(http.MethodGet, "", ""); status != http.StatusOK || strings.TrimSpace(body) != "[]" {
		test.Errorf("empty database = %d %q", status, body)
	}
	if status, body := pageCall(test, srv, artifact.URL, http.MethodGet, "/_/sdk.js", "", nil); status != http.StatusOK || !strings.Contains(body, "window.lyra") {
		test.Errorf("sdk = %d %.100s", status, body)
	}
}

func TestArtifactPageDatabaseIsolation(test *testing.T) {
	srv, _ := startArtifactsServer(test)
	token := adminToken(test, srv)
	artifact := publishPage(test, srv, token, "--database")
	other := publishPage(test, srv, token, "--database")
	plain := publishPage(test, srv, token)
	version := artifact.Versions[0].URL
	origin := strings.TrimSuffix(artifact.URL, "/")
	document := "/_/db/tasks/dns"
	for _, check := range []struct {
		name, target, method, path string
		headers                    map[string]string
		status                     int
	}{
		{"own page", artifact.URL, http.MethodPut, document, map[string]string{"Origin": origin, "Sec-Fetch-Site": "same-origin"}, 200},
		{"another artifact's page", artifact.URL, http.MethodPut, document, map[string]string{"Origin": strings.TrimSuffix(other.URL, "/"), "Sec-Fetch-Site": "same-site"}, 403},
		{"another artifact's page, without fetch metadata", artifact.URL, http.MethodPut, document, map[string]string{"Origin": strings.TrimSuffix(other.URL, "/")}, 403},
		{"another site's deletion", artifact.URL, http.MethodDelete, document, map[string]string{"Origin": "https://example.com", "Sec-Fetch-Site": "cross-site"}, 403},
		{"version's write", version, http.MethodPut, document, nil, 403},
		{"version's deletion", version, http.MethodDelete, document, nil, 403},
		{"version's read", version, http.MethodGet, document, nil, 200},
		{"version's events", version, http.MethodGet, "/_/nothing", nil, 404},
		{"another artifact's data", other.URL, http.MethodGet, document, nil, 404},
		{"no database, read", plain.URL, http.MethodGet, "/_/db", nil, 409},
		{"no database, write", plain.URL, http.MethodPut, document, nil, 409},
		{"no database, events", plain.URL, http.MethodGet, "/_/events", nil, 409},
		{"no artifact", strings.Replace(artifact.URL, artifact.ID, "art000000000000", 1), http.MethodGet, "/_/db", nil, 404},
		{"no label", strings.Replace(artifact.URL, artifact.ID+".", "", 1), http.MethodGet, "/_/db", nil, 404},
	} {
		status, body := pageCall(test, srv, check.target, check.method, check.path, `{"data":{}}`, check.headers)
		if status != check.status {
			test.Errorf("%s = %d %s, want %d", check.name, status, body, check.status)
		}
	}

	if result := runLyra(test, srv, token, "admin", "readonly", "on"); result.code != 0 {
		test.Fatalf("readonly: %s", result.stderr)
	}
	if status, body := pageCall(test, srv, artifact.URL, http.MethodPut, document, `{"data":{}}`, nil); status != http.StatusServiceUnavailable {
		test.Errorf("write while read-only = %d %s", status, body)
	}
	if status, _ := pageCall(test, srv, artifact.URL, http.MethodGet, document, "", nil); status != http.StatusOK {
		test.Errorf("read while read-only = %d", status)
	}
	if result := runLyra(test, srv, token, "admin", "readonly", "off"); result.code != 0 {
		test.Fatalf("readonly: %s", result.stderr)
	}

	site := test.TempDir()
	writeFiles(test, site, map[string]string{"index.html": "page", "_/sdk.js": "mine"})
	if result := runLyra(test, srv, token, "artifact", "publish", site); result.code != 1 || !strings.Contains(result.stderr, "reserved") {
		test.Errorf("publishing _/sdk.js: exit %d %s", result.code, result.stderr)
	}
}

func TestArtifactPageEvents(test *testing.T) {
	srv, _ := startArtifactsServer(test)
	token := adminToken(test, srv)
	artifact := publishPage(test, srv, token, "--database")
	other := publishPage(test, srv, token, "--database")
	data := func(args ...string) {
		test.Helper()
		if result := runLyra(test, srv, token, append([]string{"artifact", "data"}, args...)...); result.code != 0 {
			test.Fatalf("data %v: %s", args, result.stderr)
		}
	}
	expect := func(step, got, want string) {
		test.Helper()
		if got != want {
			test.Errorf("%s: %q, want %q", step, got, want)
		}
	}

	data("set", artifact.ID, "tasks", "old", "--body", `{}`)
	next, stop := openPageEvents(test, srv, artifact.URL)
	defer stop()
	expect("connected", next(), "ready {}")
	data("set", other.ID, "elsewhere", "one", "--body", `{}`)
	data("set", artifact.ID, "tasks", "dns", "--body", `{}`)
	expect("created", next(), `change ["tasks"]`)
	data("set", artifact.ID, "tasks", "dns", "--body", `{}`)
	expect("replaced", next(), `change ["tasks"]`)
	if status, body := pageCall(test, srv, artifact.URL, http.MethodPut, "/_/db/notes/one", `{"data":{}}`, nil); status != http.StatusOK {
		test.Fatalf("page write = %d %s", status, body)
	}
	expect("written by a page", next(), `change ["notes"]`)
	data("delete", artifact.ID, "tasks", "old")
	expect("deleted", next(), `change ["tasks"]`)
	data("delete", artifact.ID, "notes", "one")
	expect("deleted the last one", next(), `change ["notes"]`)

	if result := runLyra(test, srv, token, "artifact", "edit", artifact.ID, "--database=false"); result.code != 0 {
		test.Fatalf("turn off: %s", result.stderr)
	}
	expect("turned off", next(), "closed")
}
