package e2e

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

type documentJSON struct {
	Collection string          `json:"collection"`
	ID         string          `json:"id"`
	Data       json.RawMessage `json:"data"`
	Revision   int64           `json:"revision"`
	CreatedAt  string          `json:"created_at"`
	UpdatedAt  string          `json:"updated_at"`
	Writer     struct {
		Agent   string `json:"agent"`
		Machine string `json:"machine"`
		Chat    string `json:"chat"`
	} `json:"writer"`
}

func publishPage(test *testing.T, srv server, token string, args ...string) artifactJSON {
	test.Helper()
	page := filepath.Join(test.TempDir(), "page.html")
	writeFiles(test, filepath.Dir(page), map[string]string{"page.html": "page"})
	var published artifactJSON
	lyraJSON(test, srv, token, &published, append([]string{"artifact", "publish", page}, args...)...)
	return published
}

func TestArtifactDocuments(test *testing.T) {
	srv, _ := startArtifactsServer(test)
	token := adminToken(test, srv)
	id := publishPage(test, srv, token, "--database").ID
	data := func(args ...string) cliResult {
		test.Helper()
		return runLyra(test, srv, token, append([]string{"artifact", "data"}, args...)...)
	}
	refused := func(message string, args ...string) {
		test.Helper()
		if result := data(args...); result.code == 0 || !strings.Contains(result.stderr, message) {
			test.Errorf("data %v: exit %d %s, want %q", args, result.code, result.stderr, message)
		}
	}

	var created, merged, replaced, recreated documentJSON
	lyraJSON(test, srv, token, &created, "artifact", "data", "set", id, "tasks", "dns",
		"--body", `{"title":"Move <DNS>","done":false,"big":12345678901234567890}`, "--revision", "0")
	if compactJSON(test, created.Data) != `{"big":12345678901234567890,"done":false,"title":"Move <DNS>"}` ||
		created.Revision != 1 || created.Writer.Agent != "e2e-agent" || created.Writer.Machine != "e2e-machine" ||
		created.Writer.Chat != "e2e-chat" {
		test.Errorf("created = %+v %s", created, created.Data)
	}
	refused("409", "set", id, "tasks", "dns", "--body", `{}`, "--revision", "0")
	lyraJSON(test, srv, token, &merged, "artifact", "data", "set", id, "tasks", "dns",
		"--body", `{"done":true,"note":null}`, "--merge", "--revision", "1")
	if compactJSON(test, merged.Data) != `{"big":12345678901234567890,"done":true,"note":null,"title":"Move <DNS>"}` ||
		merged.Revision != 2 || merged.CreatedAt != created.CreatedAt || merged.UpdatedAt <= created.UpdatedAt {
		test.Errorf("merged = %+v %s", merged, merged.Data)
	}
	refused("409", "set", id, "tasks", "dns", "--body", `{}`, "--merge", "--revision", "1")
	refused("409", "delete", id, "tasks", "dns", "--revision", "1")
	lyraJSON(test, srv, token, &replaced, "artifact", "data", "set", id, "tasks", "dns", "--body", `{}`)
	if compactJSON(test, replaced.Data) != `{}` {
		test.Errorf("replaced = %s", replaced.Data)
	}

	refused("404", "get", id, "tasks", "missing")
	refused("404", "set", id, "tasks", "missing", "--body", `{}`, "--merge")
	refused("404", "delete", id, "tasks", "missing")
	refused("422", "set", id, "tasks", "a.b", "--body", `{}`)
	for _, value := range []string{`[]`, `null`, `"text"`, `{`, `{"a":1,"a":2}`} {
		refused("JSON object", "set", id, "tasks", "dns", "--body", value)
	}
	path := srv.url + "/api/artifacts/" + id + "/documents/tasks/dns"
	headers := tailnet()
	headers["Content-Type"] = "application/json"
	for _, value := range []string{`{"data":null}`, `{"data":[]}`, `{}`} {
		if status, body := call(test, http.MethodPut, path, headers, value); status/100 != 4 {
			test.Errorf("PUT %s = %d %s", value, status, body)
		}
	}

	if result := data("set", id, "notes", "one", "--body", `{"text":"hi"}`); result.code != 0 {
		test.Fatalf("set: %s", result.stderr)
	}
	var all, notes []documentJSON
	lyraJSON(test, srv, token, &all, "artifact", "data", "list", id)
	lyraJSON(test, srv, token, &notes, "artifact", "data", "list", id, "notes")
	if len(all) != 2 || all[0].Collection != "notes" || all[1].Collection != "tasks" || len(notes) != 1 {
		test.Errorf("all = %+v, notes = %+v", all, notes)
	}

	if result := data("delete", id, "tasks", "dns", "--revision", strconv.FormatInt(replaced.Revision, 10)); result.code != 0 {
		test.Fatalf("delete: %s", result.stderr)
	}
	lyraJSON(test, srv, token, &recreated, "artifact", "data", "set", id, "tasks", "dns", "--body", `{}`, "--revision", "0")
	if recreated.Revision <= replaced.Revision {
		test.Errorf("recreated with revision %d, after %d", recreated.Revision, replaced.Revision)
	}
}

func TestArtifactDatabaseSwitch(test *testing.T) {
	srv, fetch := startArtifactsServer(test)
	token := adminToken(test, srv)
	artifact := publishPage(test, srv, token)
	set := []string{"artifact", "data", "set", artifact.ID, "tasks", "dns", "--body", `{"kept":true}`}
	off := func(step string) {
		test.Helper()
		for _, args := range [][]string{set, {"artifact", "data", "list", artifact.ID}} {
			if result := runLyra(test, srv, token, args...); result.code != 1 || !strings.Contains(result.stderr, "has no database") {
				test.Errorf("%s: %v: exit %d %s", step, args, result.code, result.stderr)
			}
		}
	}
	kept := func(step string) {
		test.Helper()
		var document documentJSON
		lyraJSON(test, srv, token, &document, "artifact", "data", "get", artifact.ID, "tasks", "dns")
		if compactJSON(test, document.Data) != `{"kept":true}` {
			test.Errorf("%s: %s", step, document.Data)
		}
	}

	off("published without --database")
	publishPage(test, srv, token, "--id", artifact.ID, "--database")
	if result := runLyra(test, srv, token, set...); result.code != 0 {
		test.Fatalf("set: %s", result.stderr)
	}
	publishPage(test, srv, token, "--id", artifact.ID)
	kept("new version without --database")
	if result := runLyra(test, srv, token, "artifact", "edit", artifact.ID, "--title", "Renamed"); result.code != 0 {
		test.Fatalf("edit: %s", result.stderr)
	}
	kept("renamed")
	query := "?title=x&created=2026-01-02T03:04:05Z&updated=2026-01-02T03:04:05Z" +
		"&version_id=artv00000000009&version_created=2026-01-02T03:04:05Z"
	headers := tailnet()
	headers["Content-Type"] = "text/html"
	target := srv.url + "/api/artifacts/" + artifact.ID + "/versions/9" + query
	if status, body := call(test, http.MethodPut, target, headers, "page 9"); status != http.StatusCreated {
		test.Fatalf("import = %d %s", status, body)
	}
	kept("imported version")
	if response, content := fetch(http.MethodGet, artifact.URL+"api/artifacts/"+artifact.ID+"/documents", tailnet()); response.StatusCode != 404 {
		test.Errorf("documents on the artifacts listener = %d %q", response.StatusCode, content)
	}

	if result := runLyra(test, srv, token, "artifact", "edit", artifact.ID, "--database=false"); result.code != 0 {
		test.Fatalf("turn off: %s", result.stderr)
	}
	off("turned off")
	if result := runLyra(test, srv, token, "artifact", "edit", artifact.ID, "--database"); result.code != 0 {
		test.Fatalf("turn on: %s", result.stderr)
	}
	kept("turned on again")
}

func TestArtifactDocumentPermissions(test *testing.T) {
	srv, _ := startArtifactsServer(test)
	admin := adminToken(test, srv)
	createRepo(test, srv, admin, "acme/demo")
	createRepo(test, srv, admin, "acme/other")
	inRepo := publishPage(test, srv, admin, "--database", "-R", "acme/demo").ID
	loose := publishPage(test, srv, admin, "--database").ID
	read := createToken(test, srv, `{"name":"read","scope":"read","repos":["acme/demo"]}`)
	write := createToken(test, srv, `{"name":"write","scope":"write","repos":["acme/demo"]}`)
	other := createToken(test, srv, `{"name":"other","scope":"write","repos":["acme/other"]}`)
	for _, check := range []struct {
		name, token, artifact string
		reads, writes         bool
	}{
		{"write", write, inRepo, true, true},
		{"read", read, inRepo, true, false},
		{"another repository", other, inRepo, false, false},
		{"outside a repository", write, loose, false, false},
	} {
		for _, command := range []struct {
			args    []string
			allowed bool
		}{
			{[]string{"set", check.artifact, "tasks", "one", "--body", `{}`}, check.writes},
			{[]string{"set", check.artifact, "tasks", "one", "--body", `{}`, "--merge"}, check.writes},
			{[]string{"get", check.artifact, "tasks", "one"}, check.reads},
			{[]string{"list", check.artifact}, check.reads},
			{[]string{"delete", check.artifact, "tasks", "two"}, false},
		} {
			result := runLyra(test, srv, check.token, append([]string{"artifact", "data"}, command.args...)...)
			if command.allowed != (result.code == 0) ||
				!command.allowed && !check.writes && !strings.Contains(result.stderr, "403") {
				test.Errorf("%s: %v: exit %d %s", check.name, command.args, result.code, result.stderr)
			}
		}
	}

	documents := func() int {
		test.Helper()
		db := openDatabase(test, srv)
		defer db.Close()
		var count int
		if err := db.QueryRow("SELECT COUNT(*) FROM artifact_documents").Scan(&count); err != nil {
			test.Fatal(err)
		}
		return count
	}
	if count := documents(); count != 1 {
		test.Errorf("documents = %d, want 1", count)
	}
	if result := runLyra(test, srv, admin, "artifact", "data", "set", loose, "tasks", "one", "--body", `{}`); result.code != 0 {
		test.Fatalf("set: %s", result.stderr)
	}
	for _, args := range [][]string{{"repo", "delete", "acme/demo", "--yes"}, {"artifact", "delete", loose, "--yes"}} {
		before := documents()
		if result := runLyra(test, srv, admin, args...); result.code != 0 {
			test.Fatalf("%v: %s", args, result.stderr)
		}
		if after := documents(); after != before-1 {
			test.Errorf("%v left %d documents of %d", args, after, before)
		}
	}
}

func openDatabase(test *testing.T, srv server) *sql.DB {
	test.Helper()
	db, err := sql.Open("sqlite", "file:"+filepath.Join(srv.data, "lyra.db")+"?_pragma=busy_timeout(5000)")
	if err != nil {
		test.Fatal(err)
	}
	return db
}

func TestArtifactDocumentLimits(test *testing.T) {
	srv, _ := startArtifactsServer(test)
	token := adminToken(test, srv)
	headers := tailnet()
	headers["Content-Type"] = "application/json"
	write := func(artifact, document string, size int) (int, string) {
		test.Helper()
		target := srv.url + "/api/artifacts/" + artifact + "/documents/filled/" + document
		content := `{"data":{"text":"` + strings.Repeat("x", size-len(`{"text":""}`)) + `"}}`
		status, body := call(test, http.MethodPut, target, headers, content)
		return status, string(body)
	}
	fill := func(artifact string, count, size int) {
		test.Helper()
		db := openDatabase(test, srv)
		defer db.Close()
		_, err := db.Exec(`WITH RECURSIVE numbers (number) AS (SELECT 1 UNION ALL SELECT number + 1 FROM numbers WHERE number < ?)
			INSERT INTO artifact_documents (artifact_id, collection, id, data, size, revision, user, via, created_at, updated_at)
			SELECT ?, 'filled', number, '{}', ?, number, 'x', 'x', '2026-01-01 00:00:00', '2026-01-01 00:00:00' FROM numbers`,
			count, artifact, size)
		if err != nil {
			test.Fatal(err)
		}
	}

	many := publishPage(test, srv, token, "--database").ID
	if status, body := write(many, "large", 256<<10); status != http.StatusOK {
		test.Errorf("256 KiB = %d %s", status, body)
	}
	if status, body := write(many, "larger", 256<<10+1); status != http.StatusBadRequest || !strings.Contains(body, "256 KiB") {
		test.Errorf("over 256 KiB = %d %s", status, body)
	}
	fill(many, 4_999, 2)
	if status, body := write(many, "extra", 20); status != http.StatusBadRequest || !strings.Contains(body, "5000 documents") {
		test.Errorf("document 5,001 = %d %s", status, body)
	}
	if status, body := write(many, "1", 20); status != http.StatusOK {
		test.Errorf("replacing a document of a full database = %d %s", status, body)
	}

	heavy := publishPage(test, srv, token, "--database").ID
	fill(heavy, 80, 256<<10)
	if status, body := write(heavy, "extra", 20); status != http.StatusBadRequest || !strings.Contains(body, "20 MiB") {
		test.Errorf("over 20 MiB = %d %s", status, body)
	}
	if status, body := write(heavy, "1", 256<<10); status != http.StatusOK {
		test.Errorf("replacing a document at 20 MiB = %d %s", status, body)
	}
}
