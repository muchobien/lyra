package e2e

import (
	"net/http"
	"strings"
	"testing"
)

type artifactCommentJSON struct {
	ID        int64  `json:"id"`
	Version   int64  `json:"version"`
	VersionID string `json:"version_id"`
	Body      string `json:"body"`
	Author    struct {
		User    string `json:"user"`
		Agent   string `json:"agent"`
		Machine string `json:"machine"`
		Chat    string `json:"chat"`
	} `json:"author"`
	EventID int64 `json:"event_id"`
}

func TestArtifactComments(test *testing.T) {
	srv, _ := startArtifactsServer(test)
	token := adminToken(test, srv)
	artifact := publishPage(test, srv, token)
	id := artifact.ID
	publishPage(test, srv, token, "--id", id)
	comments := func() []artifactCommentJSON {
		test.Helper()
		var listed []artifactCommentJSON
		lyraJSON(test, srv, token, &listed, "artifact", "comments", id)
		return listed
	}
	comment := func(args ...string) artifactCommentJSON {
		test.Helper()
		var created artifactCommentJSON
		lyraJSON(test, srv, token, &created, append([]string{"artifact", "comment", id}, args...)...)
		return created
	}

	if listed := comments(); listed == nil || len(listed) != 0 {
		test.Errorf("comments = %#v, want []", listed)
	}
	latest := comment("--body", "The **total** is <wrong>")
	if latest.Version != 2 || latest.Body != "The **total** is <wrong>" || latest.Author.Agent != "e2e-agent" ||
		latest.Author.Machine != "e2e-machine" || latest.Author.Chat != "e2e-chat" {
		test.Errorf("comment = %+v", latest)
	}
	first := comment("--body", "About the first", "--version", "1")
	if first.Version != 1 || first.VersionID != artifact.Versions[0].ID {
		test.Errorf("comment = %+v, want version 1 %s", first, artifact.Versions[0].ID)
	}

	var events []struct {
		ID     int64  `json:"id"`
		Action string `json:"action"`
		Data   struct {
			Artifact string `json:"artifact"`
			Body     string `json:"body"`
			Comment  int64  `json:"comment"`
			Version  int64  `json:"version"`
		} `json:"data"`
	}
	lyraJSON(test, srv, token, &events, "event", "list", "--limit", "1")
	if event := events[0]; event.ID != first.EventID || event.Action != "artifact.commented" || event.Data.Artifact != id ||
		event.Data.Comment != first.ID || event.Data.Version != 1 || event.Data.Body != "About the first" {
		test.Errorf("event = %+v", event)
	}

	for _, check := range []struct {
		message string
		args    []string
	}{
		{"404", []string{"--body", "x", "--version", "3"}},
		{"comment body is empty", []string{"--body", " \n"}},
		{"422", []string{"--body", strings.Repeat("x", 10_001)}},
		{"needs --body", nil},
		{"--version must be", []string{"--body", "x", "--version", "0"}},
	} {
		result := runLyra(test, srv, token, append([]string{"artifact", "comment", id}, check.args...)...)
		if result.code == 0 || !strings.Contains(result.stderr, check.message) {
			test.Errorf("comment %.40v: exit %d %s, want %q", check.args, result.code, result.stderr, check.message)
		}
	}
	comment("--body", strings.Repeat("ñ", 10_000), "--version", "1")

	if result := runLyra(test, srv, token, "artifact", "delete", id, "--version", "2", "--yes"); result.code != 0 {
		test.Fatalf("delete version: %s", result.stderr)
	}
	publishPage(test, srv, token, "--id", id)
	again := comment("--body", "About the new second")
	listed := comments()
	if len(listed) != 4 || listed[0].ID != latest.ID || listed[0].VersionID != latest.VersionID || listed[3].ID != again.ID {
		test.Fatalf("comments = %+v", listed)
	}
	if again.Version != 2 || again.VersionID == latest.VersionID {
		test.Errorf("version 2 was published again, and its comment = %+v", again)
	}

	if result := runLyra(test, srv, token, "artifact", "delete", id, "--yes"); result.code != 0 {
		test.Fatalf("delete: %s", result.stderr)
	}
	if result := runLyra(test, srv, token, "artifact", "comments", id); !strings.Contains(result.stderr, "404") {
		test.Errorf("comments of a deleted artifact: exit %d %s", result.code, result.stderr)
	}
	db := openDatabase(test, srv)
	defer db.Close()
	var left int
	if err := db.QueryRow("SELECT COUNT(*) FROM artifact_comments").Scan(&left); err != nil || left != 0 {
		test.Errorf("%d comments left after deleting their artifact, %v", left, err)
	}
}

func TestArtifactCommentAccess(test *testing.T) {
	srv, _ := startArtifactsServer(test)
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/demo")
	createRepo(test, srv, token, "acme/other")
	inRepo := publishPage(test, srv, token, "--repo", "acme/demo")
	outside := publishPage(test, srv, token)
	if want := srv.url + "/artifacts/" + inRepo.ID; inRepo.LyraURL != want {
		test.Errorf("lyra_url = %q, want %q", inRepo.LyraURL, want)
	}

	for _, check := range []struct {
		token         string
		artifact      string
		list, comment bool
	}{
		{`{"name":"read","scope":"read","repos":["acme/demo"]}`, inRepo.ID, true, false},
		{`{"name":"write","scope":"write","repos":["acme/demo"]}`, inRepo.ID, true, true},
		{`{"name":"other","scope":"write","repos":["acme/other"]}`, inRepo.ID, false, false},
		{`{"name":"outside","scope":"write","repos":["acme/demo"]}`, outside.ID, false, false},
	} {
		limited := createToken(test, srv, check.token)
		for action, allowed := range map[string]bool{"comments": check.list, "comment": check.comment} {
			args := []string{"artifact", action, check.artifact}
			if action == "comment" {
				args = append(args, "--body", "x")
			}
			result := runLyra(test, srv, limited, args...)
			if allowed != (result.code == 0) || !allowed && !strings.Contains(result.stderr, "403") {
				test.Errorf("%s %s: exit %d %s, want allowed %v", check.token, action, result.code, result.stderr, allowed)
			}
		}
	}

	for _, method := range []string{http.MethodGet, http.MethodPost} {
		path := "/api/artifacts/" + outside.ID + "/comments"
		if status, body := pageCall(test, srv, outside.URL, method, path, `{"body":"x"}`, tailnet()); status/100 != 4 {
			test.Errorf("%s comments on the artifacts listener = %d %s", method, status, body)
		}
	}
	var listed []artifactCommentJSON
	if lyraJSON(test, srv, token, &listed, "artifact", "comments", outside.ID); len(listed) != 0 {
		test.Errorf("comments from the artifacts listener = %+v", listed)
	}
}
