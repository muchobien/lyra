package e2e

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

type artifactJSON struct {
	ID       string `json:"id"`
	Repo     string `json:"repo"`
	Pull     int64  `json:"pull"`
	Name     string `json:"name"`
	Title    string `json:"title"`
	Pinned   bool   `json:"pinned"`
	URL      string `json:"url"`
	Versions []struct {
		ID        string `json:"id"`
		Number    int64  `json:"number"`
		Commit    string `json:"commit"`
		Note      string `json:"note"`
		Files     int64  `json:"files"`
		URL       string `json:"url"`
		Publisher struct {
			Agent   string `json:"agent"`
			Machine string `json:"machine"`
		} `json:"publisher"`
	} `json:"versions"`
}

func freeAddress(test *testing.T) string {
	test.Helper()
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		test.Fatal(err)
	}
	defer listener.Close()
	return listener.Addr().String()
}

func startArtifactsServer(test *testing.T) (server, func(method, target string, headers map[string]string) (*http.Response, string)) {
	test.Helper()
	pages := freeAddress(test)
	_, port, _ := net.SplitHostPort(pages)
	srv := startServerAt(test, freeAddress(test), filepath.Join(test.TempDir(), "data"), "127.0.0.1",
		"--artifacts-listen", pages, "--artifacts-url", "http://artifacts.test:"+port)
	return srv, func(method, target string, headers map[string]string) (*http.Response, string) {
		test.Helper()
		return fetchArtifact(test, pages, method, target, headers)
	}
}

func fetchArtifact(test *testing.T, pages, method, target string, headers map[string]string) (*http.Response, string) {
	test.Helper()
	parsed, err := url.Parse(target)
	if err != nil {
		test.Fatal(err)
	}
	host := parsed.Host
	parsed.Host = pages
	request, err := http.NewRequest(method, parsed.String(), nil)
	if err != nil {
		test.Fatal(err)
	}
	request.Host = host
	for name, value := range headers {
		request.Header.Set(name, value)
	}
	client := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	response, err := client.Do(request)
	if err != nil {
		test.Fatal(err)
	}
	defer response.Body.Close()
	content, err := io.ReadAll(response.Body)
	if err != nil {
		test.Fatal(err)
	}
	return response, string(content)
}

func writeFiles(test *testing.T, dir string, files map[string]string) {
	test.Helper()
	for name, content := range files {
		file := filepath.Join(dir, name)
		if err := os.MkdirAll(filepath.Dir(file), 0o755); err != nil {
			test.Fatal(err)
		}
		if err := os.WriteFile(file, []byte(content), 0o600); err != nil {
			test.Fatal(err)
		}
	}
}

func storedArtifactFiles(test *testing.T, srv server) int {
	test.Helper()
	count := 0
	err := filepath.WalkDir(filepath.Join(srv.data, "blobs", "lyra", "artifact-files"), func(_ string, entry os.DirEntry, err error) error {
		if err == nil && !entry.IsDir() {
			count++
		}
		return nil
	})
	if err != nil {
		test.Fatal(err)
	}
	return count
}

func TestArtifacts(test *testing.T) {
	srv, fetch := startArtifactsServer(test)
	token := adminToken(test, srv)
	site := filepath.Join(test.TempDir(), "site")
	writeFiles(test, site, map[string]string{
		"index.html":            "<h1>one</h1>",
		"docs/index.html":       "docs",
		"about.html":            "about",
		"404.html":              "nothing here",
		"app.js":                "export {}",
		"same.txt":              "docs",
		".env":                  "SECRET=1",
		"node_modules/x/a.html": "dependency",
	})

	var first artifactJSON
	lyraJSON(test, srv, token, &first, "artifact", "publish", site, "--note", "first")
	if first.Title != "site" || first.Repo != "" || len(first.Versions) != 1 || first.Versions[0].Files != 6 ||
		first.Versions[0].Publisher.Agent != "e2e-agent" || first.Versions[0].Publisher.Machine != "e2e-machine" {
		test.Fatalf("published = %+v", first)
	}
	if count := storedArtifactFiles(test, srv); count != 5 {
		test.Errorf("stored files = %d, want 5: same.txt and docs/index.html are equal", count)
	}
	for _, check := range []struct {
		path, body, location string
		status               int
	}{
		{path: "", body: "<h1>one</h1>", status: 200},
		{path: "docs/", body: "docs", status: 200},
		{path: "docs?x=1", location: "/docs/?x=1", status: 301},
		{path: "about", body: "about", status: 200},
		{path: "app.js", body: "export {}", status: 200},
		{path: "missing", body: "nothing here", status: 404},
		{path: ".env", body: "nothing here", status: 404},
		{path: "node_modules/x/a.html", body: "nothing here", status: 404},
		{path: "%2e%2e/%2e%2e/lyra.db", body: "nothing here", status: 404},
	} {
		response, content := fetch(http.MethodGet, first.URL+check.path, nil)
		if response.StatusCode != check.status || check.body != "" && content != check.body ||
			response.Header.Get("Location") != check.location {
			test.Errorf("GET %q = %d %q %v", check.path, response.StatusCode, content, response.Header)
		}
	}

	root := strings.Replace(first.URL, first.ID+".", "", 1)
	if response, _ := fetch(http.MethodGet, root+"a/"+first.ID, nil); response.StatusCode != 302 ||
		response.Header.Get("Location") != first.URL {
		test.Errorf("gallery link = %d %v", response.StatusCode, response.Header)
	}
	if response, _ := fetch(http.MethodGet, root+"a/art000000000000", nil); response.StatusCode != 404 {
		test.Errorf("gallery link to nothing = %d, want 404", response.StatusCode)
	}
	for path, want := range map[string]int{
		"/artifacts": 200, "/artifacts/" + first.ID: 200, "/artifacts/art000000000000": 404,
	} {
		if status, _ := call(test, http.MethodGet, srv.url+path, tailnet(), ""); status != want {
			test.Errorf("GET %s = %d, want %d", path, status, want)
		}
	}

	page := filepath.Join(test.TempDir(), "two.html")
	writeFiles(test, filepath.Dir(page), map[string]string{"two.html": "<h1>two</h1>"})
	var second artifactJSON
	lyraJSON(test, srv, token, &second, "artifact", "publish", page, "--id", first.ID)
	if second.Title != "site" || len(second.Versions) != 2 || second.Versions[0].Number != 2 {
		test.Fatalf("second version = %+v", second)
	}
	response, content := fetch(http.MethodGet, first.URL, nil)
	if content != "<h1>two</h1>" || response.Header.Get("Cache-Control") != "no-cache" ||
		response.Header.Get("Content-Type") != "text/html; charset=utf-8" {
		test.Errorf("latest = %q %v", content, response.Header)
	}
	etag := response.Header.Get("ETag")
	if response, _ := fetch(http.MethodGet, first.URL, map[string]string{"If-None-Match": etag}); response.StatusCode != 304 {
		test.Errorf("revalidation = %d, want 304", response.StatusCode)
	}
	if response, content := fetch(http.MethodGet, first.URL, map[string]string{"Range": "bytes=4-6"}); response.StatusCode != 206 || content != "two" {
		test.Errorf("range = %d %q", response.StatusCode, content)
	}
	response, content = fetch(http.MethodGet, first.Versions[0].URL, nil)
	if content != "<h1>one</h1>" || !strings.Contains(response.Header.Get("Cache-Control"), "immutable") {
		test.Errorf("first version = %q %v", content, response.Header)
	}

	var edited artifactJSON
	lyraJSON(test, srv, token, &edited, "artifact", "edit", first.ID, "--title", "Renamed", "--pin")
	if edited.Title != "Renamed" || !edited.Pinned || len(edited.Versions) != 2 {
		test.Errorf("edited = %+v", edited)
	}
	var checked struct {
		Checked int   `json:"checked"`
		Missing []any `json:"missing"`
	}
	lyraJSON(test, srv, token, &checked, "admin", "storage-check")
	if checked.Checked != 6 || len(checked.Missing) != 0 {
		test.Errorf("storage-check = %+v", checked)
	}

	if result := runLyra(test, srv, token, "artifact", "delete", first.ID, "--version", "1", "--yes"); result.code != 0 {
		test.Fatalf("delete version: %s", result.stderr)
	}
	if response, _ := fetch(http.MethodGet, first.Versions[0].URL, nil); response.StatusCode != 404 {
		test.Errorf("deleted version = %d, want 404", response.StatusCode)
	}
	if count := storedArtifactFiles(test, srv); count != 1 {
		test.Errorf("stored files after deleting version 1 = %d, want 1", count)
	}
	if result := runLyra(test, srv, token, "artifact", "delete", first.ID, "--version", "2", "--yes"); result.code != 1 ||
		!strings.Contains(result.stderr, "409") {
		test.Errorf("delete the only version: exit %d %s", result.code, result.stderr)
	}
	if result := runLyra(test, srv, token, "artifact", "delete", first.ID, "--yes"); result.code != 0 {
		test.Fatalf("delete: %s", result.stderr)
	}
	if count := storedArtifactFiles(test, srv); count != 0 {
		test.Errorf("stored files after deleting = %d, want 0", count)
	}
}

func TestPullArtifacts(test *testing.T) {
	srv, fetch := startArtifactsServer(test)
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/demo")
	createRepo(test, srv, token, "acme/other")
	source := newSource(test)
	commitFile(test, source, "a.txt", "one", "first")
	remote := strings.Replace(srv.url, "http://", "http://x:"+token+"@", 1) + "/acme/demo.git"
	mustGit(test, source, "push", "-q", remote, "main")
	mustGit(test, source, "switch", "-q", "-c", "feature")
	commitFile(test, source, "a.txt", "two", "second")
	mustGit(test, source, "push", "-q", remote, "feature")
	firstHead := mustGit(test, source, "rev-parse", "HEAD")
	if result := runLyra(test, srv, token, "pr", "create", "-R", "acme/demo", "--title", "Change", "--head", "feature", "--base", "main"); result.code != 0 {
		test.Fatalf("pr create: %s", result.stderr)
	}
	page := filepath.Join(test.TempDir(), "ui.html")
	writeFiles(test, filepath.Dir(page), map[string]string{"ui.html": "before"})

	var first, second artifactJSON
	lyraJSON(test, srv, token, &first, "artifact", "publish", page, "-R", "acme/demo", "--pr", "1", "--title", "Screens")
	commitFile(test, source, "a.txt", "three", "third")
	mustGit(test, source, "push", "-q", remote, "feature")
	head := mustGit(test, source, "rev-parse", "HEAD")
	writeFiles(test, filepath.Dir(page), map[string]string{"ui.html": "after"})
	lyraJSON(test, srv, token, &second, "artifact", "publish", page, "-R", "acme/demo", "--pr", "1")
	if first.Name != "ui" || first.Versions[0].Commit != firstHead || second.ID != first.ID || second.Title != "Screens" ||
		len(second.Versions) != 2 || second.Versions[0].Commit != head || second.Versions[1].Commit != firstHead {
		test.Fatalf("first = %+v\nsecond = %+v", first, second)
	}

	var loose artifactJSON
	lyraJSON(test, srv, token, &loose, "artifact", "publish", page)
	var listed []artifactJSON
	lyraJSON(test, srv, token, &listed, "artifact", "list", "-R", "acme/demo", "--pr", "1")
	if len(listed) != 1 || listed[0].ID != first.ID {
		test.Errorf("pull request artifacts = %+v", listed)
	}

	other := createToken(test, srv, `{"name":"other","scope":"write","repos":["acme/other"]}`)
	listed = nil
	lyraJSON(test, srv, other, &listed, "artifact", "list")
	if len(listed) != 0 {
		test.Errorf("another repository's token lists %+v", listed)
	}
	for _, args := range [][]string{
		{"view", first.ID},
		{"view", loose.ID},
		{"publish", page},
		{"publish", page, "--id", first.ID},
		{"publish", page, "-R", "acme/demo"},
		{"delete", loose.ID, "--yes"},
	} {
		if result := runLyra(test, srv, other, append([]string{"artifact"}, args...)...); result.code != 1 ||
			!strings.Contains(result.stderr, "403") {
			test.Errorf("artifact %v with another repository's token: exit %d %s", args, result.code, result.stderr)
		}
	}

	if result := runLyra(test, srv, token, "repo", "delete", "acme/demo", "--yes"); result.code != 0 {
		test.Fatalf("repo delete: %s", result.stderr)
	}
	if response, _ := fetch(http.MethodGet, first.URL, nil); response.StatusCode != 404 {
		test.Errorf("artifact of a deleted repository = %d, want 404", response.StatusCode)
	}
	if response, content := fetch(http.MethodGet, loose.URL, nil); response.StatusCode != 200 || content != "after" {
		test.Errorf("artifact sharing a file with a deleted one = %d %q", response.StatusCode, content)
	}
}

func TestArtifactUploads(test *testing.T) {
	srv, fetch := startArtifactsServer(test)
	token := adminToken(test, srv)
	archive := func(names ...string) string {
		var packed bytes.Buffer
		compressed := gzip.NewWriter(&packed)
		writer := tar.NewWriter(compressed)
		for _, name := range names {
			writer.WriteHeader(&tar.Header{Name: name, Mode: 0o644, Size: 1, Typeflag: tar.TypeReg})
			writer.Write([]byte("x"))
		}
		writer.Close()
		compressed.Close()
		return packed.String()
	}
	for _, check := range []struct {
		name, contentType, body, message string
	}{
		{"parent path", "application/gzip", archive("index.html", "../escape"), "outside"},
		{"absolute path", "application/gzip", archive("index.html", "/etc/x"), "outside"},
		{"duplicate", "application/gzip", archive("index.html", "./index.html"), "twice"},
		{"no index", "application/gzip", archive("docs/index.html"), "no index.html"},
		{"not gzip", "application/gzip", "plain", "archive"},
		{"wrong type", "image/png", "x", "text/html"},
	} {
		headers := bearer(token)
		headers["Content-Type"] = check.contentType
		status, body := call(test, http.MethodPost, srv.url+"/api/artifacts?title=x", headers, check.body)
		if status != http.StatusBadRequest || !strings.Contains(string(body), check.message) {
			test.Errorf("%s = %d %s", check.name, status, body)
		}
	}
	entries, err := os.ReadDir(filepath.Join(srv.data, "tmp"))
	if err != nil || len(entries) != 0 {
		test.Errorf("left in tmp: %v %v", entries, err)
	}

	page := filepath.Join(test.TempDir(), "page.html")
	writeFiles(test, filepath.Dir(page), map[string]string{"page.html": "page"})
	var published artifactJSON
	lyraJSON(test, srv, token, &published, "artifact", "publish", page)
	host, err := url.Parse(published.URL)
	if err != nil {
		test.Fatal(err)
	}
	base := "http://" + strings.TrimPrefix(host.Host, published.ID+".")
	for _, target := range []string{base + "/api/me", published.URL + "api/artifacts", published.URL + "api/me", base + "/"} {
		if response, content := fetch(http.MethodGet, target, tailnet()); response.StatusCode != 404 {
			test.Errorf("GET %s on the artifacts listener = %d %q", target, response.StatusCode, content)
		}
	}
	if response, _ := fetch(http.MethodPost, published.URL, tailnet()); response.StatusCode != 405 {
		test.Errorf("POST on the artifacts listener = %d, want 405", response.StatusCode)
	}

	plain := startServer(test, "127.0.0.1")
	if result := runLyra(test, plain, adminToken(test, plain), "artifact", "publish", page); result.code != 1 ||
		!strings.Contains(result.stderr, "artifacts are off") {
		test.Errorf("publish without --artifacts-url: exit %d %s", result.code, result.stderr)
	}
}

func TestImportArtifacts(test *testing.T) {
	srv, fetch := startArtifactsServer(test)
	admin := adminToken(test, srv)
	put := func(token, version, content string, changes map[string]string) (int, string) {
		test.Helper()
		query := url.Values{
			"title": {"Old page"}, "description": {"Moved"}, "pinned": {"true"},
			"created": {"2026-01-02T03:04:05Z"}, "updated": {"2026-02-03T04:05:06Z"},
			"version_id": {"artv0000000000" + version}, "version_created": {"2026-01-02T03:04:0" + version + "Z"},
			"note": {"note " + version},
		}
		for name, value := range changes {
			query.Set(name, value)
		}
		target := "http://" + srv.address + "/api/artifacts/art0123456789ab/versions/" + version + "?" + query.Encode()
		request, err := http.NewRequest(http.MethodPut, target, strings.NewReader(content))
		if err != nil {
			test.Fatal(err)
		}
		request.Header.Set("Authorization", "Bearer "+token)
		request.Header.Set("Content-Type", "text/html")
		response, err := http.DefaultClient.Do(request)
		if err != nil {
			test.Fatal(err)
		}
		defer response.Body.Close()
		body, err := io.ReadAll(response.Body)
		if err != nil {
			test.Fatal(err)
		}
		return response.StatusCode, string(body)
	}

	var before, after []struct{ ID int64 }
	lyraJSON(test, srv, admin, &before, "event", "list")
	for _, version := range []string{"2", "1"} {
		if status, body := put(admin, version, "page "+version, nil); status != http.StatusCreated {
			test.Fatalf("import version %s = %d %s", version, status, body)
		}
	}
	lyraJSON(test, srv, admin, &after, "event", "list")
	if len(before) != len(after) {
		test.Errorf("importing recorded %d events", len(after)-len(before))
	}

	var imported struct {
		artifactJSON
		CreatedAt string `json:"created_at"`
		UpdatedAt string `json:"updated_at"`
	}
	lyraJSON(test, srv, admin, &imported, "artifact", "view", "art0123456789ab")
	if imported.Title != "Old page" || !imported.Pinned || imported.CreatedAt != "2026-01-02T03:04:05Z" ||
		imported.UpdatedAt != "2026-02-03T04:05:06Z" || len(imported.Versions) != 2 ||
		imported.Versions[0].Number != 2 || imported.Versions[1].ID != "artv00000000001" {
		test.Errorf("imported = %+v", imported)
	}
	if _, content := fetch(http.MethodGet, imported.URL, nil); content != "page 2" {
		test.Errorf("latest = %q", content)
	}
	if _, content := fetch(http.MethodGet, imported.Versions[1].URL, nil); content != "page 1" {
		test.Errorf("version 1 = %q", content)
	}

	stored := storedArtifactFiles(test, srv)
	write := createToken(test, srv, `{"name":"writer","scope":"write"}`)
	for _, check := range []struct {
		status         int
		token, message string
		changes        map[string]string
	}{
		{http.StatusConflict, admin, "already exists", nil},
		{http.StatusConflict, admin, "already exists", map[string]string{"version_id": "artv00000000009"}},
		{http.StatusForbidden, write, "admin", nil},
	} {
		status, body := put(check.token, "1", "other", check.changes)
		if status != check.status || !strings.Contains(body, check.message) {
			test.Errorf("import = %d %s, want %d with %q", status, body, check.status, check.message)
		}
	}
	if status, _ := put(admin, "3", "other", map[string]string{"version_id": "../x"}); status/100 != 4 {
		test.Errorf("import with a bad ID = %d", status)
	}
	if left := storedArtifactFiles(test, srv); left != stored {
		test.Errorf("refused imports left %d files, want %d", left, stored)
	}

	var edited struct {
		UpdatedAt string `json:"updated_at"`
	}
	lyraJSON(test, srv, admin, &edited, "artifact", "edit", "art0123456789ab", "--title", "New title")
	if edited.UpdatedAt <= imported.UpdatedAt {
		test.Errorf("editing left updated_at at %s", edited.UpdatedAt)
	}
	var published artifactJSON
	page := filepath.Join(test.TempDir(), "next.html")
	if err := os.WriteFile(page, []byte("page 3"), 0o600); err != nil {
		test.Fatal(err)
	}
	lyraJSON(test, srv, admin, &published, "artifact", "publish", page, "--id", "art0123456789ab")
	if len(published.Versions) != 3 || published.Versions[0].Number != 3 {
		test.Errorf("published after the import = %+v", published)
	}
}
