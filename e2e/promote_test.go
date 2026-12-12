package e2e

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"
)

type promotion struct {
	ID         int64  `json:"id"`
	Status     string `json:"status"`
	Error      string `json:"error"`
	Source     string `json:"source"`
	SourceSHA  string `json:"source_sha"`
	Base       string `json:"base"`
	BaseSHA    string `json:"base_sha"`
	CommitSHA  string `json:"commit_sha"`
	Target     string `json:"target"`
	GitHubPull int64  `json:"github_pull"`
	GitHubURL  string `json:"github_url"`
	Draft      bool   `json:"draft"`
	Body       string `json:"body"`
	Commits    []struct {
		SHA      string `json:"sha"`
		Subject  string `json:"subject"`
		Promoted string `json:"promoted"`
	} `json:"commits"`
}

func importFromGitHub(test *testing.T, srv server, token string, hub *fakeGitHub, name string) {
	test.Helper()
	owner, _, _ := strings.Cut(name, "/")
	if result := runLyra(test, srv, token, "owner", "create", owner); result.code != 0 {
		test.Fatalf("owner create: %+v", result)
	}
	tokenFile := filepath.Join(test.TempDir(), "token")
	if err := os.WriteFile(tokenFile, []byte(githubToken), 0o600); err != nil {
		test.Fatal(err)
	}
	upstream := hub.url + "/" + name
	if result := runLyra(test, srv, token, "repo", "create", name, "--upstream", upstream, "--token-file", tokenFile); result.code != 0 {
		test.Fatalf("repo create --upstream: %+v", result)
	}
}

func TestPromote(test *testing.T) {
	hub := startGitHub(test)
	github := hub.createRepo(test, "acme/api")
	srv := startServerWithGitHub(test, hub)
	token := adminToken(test, srv)
	writer := createToken(test, srv, `{"name":"agent","scope":"write","repos":["acme/api"]}`)
	team := newSource(test)
	commitFile(test, team, "README.md", "# API\n", "m1")
	mustGit(test, team, "push", "-q", github, "main")
	importFromGitHub(test, srv, token, hub, "acme/api")
	auth := "http.extraHeader=Authorization: Bearer " + token

	agent := filepath.Join(test.TempDir(), "agent")
	mustGit(test, "", "-c", auth, "clone", "-q", srv.url+"/acme/api.git", agent)
	mustGit(test, agent, "checkout", "-q", "-b", "agent/a")
	commitFile(test, agent, "a.txt", "a1\n", "a1")
	commitFile(test, agent, "a.txt", "a1\na2\n", "a2")
	mustGit(test, agent, "-c", auth, "push", "-q", "origin", "agent/a")
	mustGit(test, agent, "checkout", "-q", "-b", "agent/b")
	commitFile(test, agent, "b.txt", "b1\n", "b1")
	mustGit(test, agent, "-c", auth, "push", "-q", "origin", "agent/b")
	lyraJSON(test, srv, writer, &struct{}{}, "pr", "create", "-R", "acme/api", "--head", "agent/a", "--title", "Feature A")
	lyraJSON(test, srv, writer, &struct{}{}, "pr", "create", "-R", "acme/api", "--head", "agent/b", "--base", "agent/a",
		"--title", "Feature B")

	var preview promotion
	lyraJSON(test, srv, writer, &preview, "promote", "-R", "acme/api", "1", "--dry-run")
	if preview.Status != "preview" || preview.ID != 0 || len(preview.Commits) != 2 || preview.Commits[1].Promoted == "" ||
		preview.Target != "lyra/agent/a" || preview.Base != "main" || !preview.Draft {
		test.Errorf("dry run = %+v", preview)
	}
	if result := runLyra(test, srv, writer, "promote", "-R", "acme/api", "1"); result.code != 1 || !strings.Contains(result.stderr, "lacks admin") {
		test.Errorf("writer promote: %+v", result)
	}
	if result := runLyra(test, srv, token, "promote", "-R", "acme/api", "2"); result.code != 1 || !strings.Contains(result.stderr, "agent/a isn't synced from GitHub and hasn't been promoted") {
		test.Errorf("stacked before its base: %+v", result)
	}
	if result := runLyra(test, srv, token, "promote", "-R", "acme/api", "1", "--expect", preview.BaseSHA); result.code != 1 || !strings.Contains(result.stderr, "agent/a is at") {
		test.Errorf("promote with a stale expect: %+v", result)
	}

	commitFile(test, team, "main.txt", "m2\n", "m2")
	mustGit(test, team, "push", "-q", github, "main")
	lyraJSON(test, srv, token, &struct{}{}, "upstream", "sync", "-R", "acme/api")
	m2 := mustGit(test, team, "rev-parse", "HEAD")

	var first promotion
	lyraJSON(test, srv, token, &first, "promote", "-R", "acme/api", "1", "--label", "AI-Created", "--assignee", "@me", "--reviewer", "hubot")
	if first.Status != "opened" || first.GitHubPull != 1 || first.BaseSHA != m2 || first.Error != "" {
		test.Fatalf("promote 1 = %+v", first)
	}
	if pull := hub.pull("acme/api", "1"); !slices.Equal(pull.Labels, []string{"AI-Created"}) ||
		!slices.Equal(pull.Assignees, []string{githubLogin}) || !slices.Equal(pull.Reviewers, []string{"hubot"}) {
		test.Errorf("GitHub pull 1 details = %+v", pull)
	}
	if got := mustGit(test, "", "--git-dir", github, "rev-parse", "lyra/agent/a"); got != first.CommitSHA {
		test.Errorf("GitHub lyra/agent/a = %s, want %s", got, first.CommitSHA)
	}
	if got := mustGit(test, "", "--git-dir", github, "rev-parse", "lyra/agent/a~2"); got != m2 {
		test.Errorf("promoted commits start from %s, want GitHub's main %s", got, m2)
	}
	octo := githubName + " <" + githubEmail + ">"
	if raw := mustGit(test, "", "--git-dir", github, "cat-file", "-p", "lyra/agent/a"); !strings.Contains(raw, "gpgsig") ||
		!strings.Contains(raw, "author "+octo) || !strings.Contains(raw, "committer "+octo) ||
		!strings.HasSuffix(raw, "\n\na2") {
		test.Errorf("promoted commit:\n%s", raw)
	}
	signers := filepath.Join(test.TempDir(), "allowed_signers")
	if err := os.WriteFile(signers, []byte(hub.allowedSigners()), 0o600); err != nil {
		test.Fatal(err)
	}
	for _, commit := range []string{"lyra/agent/a", "lyra/agent/a~1"} {
		mustGit(test, "", "--git-dir", github, "-c", "gpg.ssh.allowedSignersFile="+signers, "verify-commit", commit)
	}
	if pull := hub.pull("acme/api", "1"); pull.Base.Ref != "main" || pull.Head.Ref != "lyra/agent/a" || pull.Title != "Feature A" || !pull.Draft {
		test.Errorf("GitHub pull 1 = %+v", pull)
	}

	var stacked promotion
	lyraJSON(test, srv, token, &stacked, "promote", "-R", "acme/api", "2", "--ready")
	if stacked.Status != "opened" || stacked.Base != "lyra/agent/a" || stacked.BaseSHA != first.CommitSHA || stacked.GitHubPull != 2 {
		test.Fatalf("stacked promote = %+v", stacked)
	}
	if got := mustGit(test, "", "--git-dir", github, "rev-parse", "lyra/agent/b~1"); got != first.CommitSHA {
		test.Errorf("lyra/agent/b starts from %s, want %s", got, first.CommitSHA)
	}
	if pull := hub.pull("acme/api", "2"); pull.Base.Ref != "lyra/agent/a" || pull.Draft {
		test.Errorf("GitHub pull 2 = %+v", pull)
	}

	mustGit(test, agent, "checkout", "-q", "agent/a")
	commitFile(test, agent, "a.txt", "a1\na2\na3\n", "a3")
	mustGit(test, agent, "-c", auth, "push", "-q", "origin", "agent/a")
	if result := runLyra(test, srv, token, "promote", "-R", "acme/api", "2", "--dry-run"); result.code != 1 || !strings.Contains(result.stderr, "has commits newer than promotion") {
		test.Errorf("stacked promote over a moved base: %+v", result)
	}
	var again promotion
	status, uploaded := call(test, http.MethodPost, srv.url+"/api/repos/acme/api/attachments?name=a3.png",
		map[string]string{"Authorization": "Bearer " + token, "Content-Type": "image/png"}, "a3 screenshot")
	var shot struct {
		URL string `json:"url"`
	}
	if err := json.Unmarshal(uploaded, &shot); status != http.StatusCreated || err != nil {
		test.Fatalf("upload attachment: %d %s", status, uploaded)
	}
	body := "Adds a3.\n\n![a3](" + shot.URL + ")"
	lyraJSON(test, srv, token, &again, "promote", "-R", "acme/api", "1", "--title", "Feature A, revised", "--body", body)
	if again.Status != "opened" || again.GitHubPull != 1 || again.BaseSHA != m2 || len(again.Commits) != 3 {
		test.Errorf("promote 1 again = %+v", again)
	}
	want := "Adds a3.\n\n![a3](" + hub.url + "/user-attachments/assets/1)"
	if pull := hub.pull("acme/api", "1"); pull.Title != "Feature A, revised" || pull.Body != want || len(pull.Labels) != 1 ||
		!slices.Equal(hub.uploads, []string{"a3.png"}) || again.Body != body {
		test.Errorf("GitHub pull 1 after promoting again = %+v, uploads %v, promotion body %q", pull, hub.uploads, again.Body)
	}
	var restacked promotion
	lyraJSON(test, srv, token, &restacked, "promote", "-R", "acme/api", "2")
	if restacked.GitHubPull != 2 || restacked.BaseSHA != again.CommitSHA {
		test.Errorf("promote 2 again = %+v", restacked)
	}
	if got := mustGit(test, "", "--git-dir", github, "rev-parse", "lyra/agent/b~1"); got != again.CommitSHA {
		test.Errorf("lyra/agent/b starts from %s, want %s", got, again.CommitSHA)
	}

	mustGit(test, agent, "checkout", "-q", "-b", "agent/c", "main")
	commitFile(test, agent, "c.txt", "c1\n", "c1")
	commitFile(test, agent, "c.txt", "c1\nc2\n", "c2")
	mustGit(test, agent, "-c", auth, "push", "-q", "origin", "agent/c")
	mustGit(test, team, "push", "-q", github, "main:refs/heads/lyra/agent/c")
	var blocked promotion
	lyraJSON(test, srv, token, &blocked, "promote", "-R", "acme/api", "--branch", "agent/c", "--mode", "squash", "--title", "Feature C")
	if blocked.Status != "failed" || !strings.Contains(blocked.Error, "pick another target") || strings.Contains(blocked.Error, githubToken) {
		test.Errorf("promote over a GitHub branch = %+v", blocked)
	}
	mustGit(test, team, "push", "-q", github, ":refs/heads/lyra/agent/c")
	var retried promotion
	lyraJSON(test, srv, token, &retried, "promotion", "retry", "-R", "acme/api", strconv.FormatInt(blocked.ID, 10))
	if retried.Status != "opened" || retried.GitHubPull != 3 {
		test.Errorf("retry = %+v", retried)
	}
	if got := mustGit(test, "", "--git-dir", github, "rev-list", "--count", "main..lyra/agent/c"); got != "1" {
		test.Errorf("squash pushed %s commits", got)
	}
	if got := mustGit(test, "", "--git-dir", github, "log", "-1", "--format=%s%n%an%n%(trailers:key=Co-authored-by,valueonly)", "lyra/agent/c"); got != "Feature C\n"+githubName {
		test.Errorf("squash commit = %q", got)
	}
	if result := runLyra(test, srv, token, "promotion", "retry", "-R", "acme/api", strconv.FormatInt(blocked.ID, 10)); result.code != 1 || !strings.Contains(result.stderr, "only failed promotions") {
		test.Errorf("retry an opened promotion: %+v", result)
	}
	if result := runLyra(test, srv, token, "promote", "-R", "acme/api", "--branch", "main"); result.code != 1 || !strings.Contains(result.stderr, "main is synced from GitHub") {
		test.Errorf("promote main: %+v", result)
	}
	if refs := mustGit(test, agent, "-c", auth, "ls-remote", "origin"); strings.Contains(refs, "refs/promotions") {
		test.Errorf("ls-remote shows promotion refs:\n%s", refs)
	}

	var list []promotion
	lyraJSON(test, srv, writer, &list, "promotion", "list", "-R", "acme/api")
	if len(list) != 5 || list[0].ID != 5 {
		test.Errorf("promotion list = %+v", list)
	}
	var events []struct {
		Action string `json:"action"`
	}
	lyraJSON(test, srv, token, &events, "event", "list", "--repo", "acme/api")
	actions := map[string]int{}
	for _, event := range events {
		actions[event.Action]++
	}
	if actions["promotion.opened"] != 5 || actions["promotion.pushed"] != 5 || actions["promotion.failed"] != 1 {
		test.Errorf("events = %v", actions)
	}

	merged := hub.merge(test, "acme/api", "1")
	hub.pull("acme/api", "3").State = "closed"
	lyraJSON(test, srv, writer, &struct{}{}, "upstream", "sync", "-R", "acme/api")
	lyraJSON(test, srv, writer, &list, "promotion", "list", "-R", "acme/api")
	statuses := []string{}
	for _, promoted := range list {
		statuses = append(statuses, promoted.Status)
	}
	if got := strings.Join(statuses, ","); got != "closed,opened,merged,opened,merged" {
		test.Errorf("statuses after the GitHub merge = %s", got)
	}
	var pulls []struct {
		Number   int64  `json:"number"`
		State    string `json:"state"`
		Base     string `json:"base"`
		MergeSHA string `json:"merge_sha"`
	}
	lyraJSON(test, srv, writer, &pulls, "pr", "list", "-R", "acme/api", "--state", "all")
	for _, pull := range pulls {
		switch {
		case pull.Number == 1 && (pull.State != "merged" || pull.MergeSHA != merged):
			test.Errorf("Lyra pull 1 after the GitHub merge = %+v", pull)
		case pull.Number == 2 && (pull.State != "open" || pull.Base != "main"):
			test.Errorf("stacked pull 2 after the GitHub merge = %+v", pull)
		}
	}
	var onMain promotion
	lyraJSON(test, srv, token, &onMain, "promote", "-R", "acme/api", "2")
	if onMain.Base != "main" || onMain.BaseSHA != merged || onMain.GitHubPull != 2 || len(onMain.Commits) != 1 {
		test.Errorf("promote 2 after its base merged = %+v", onMain)
	}
	if pull := hub.pull("acme/api", "2"); pull.Base.Ref != "main" {
		test.Errorf("GitHub pull 2 base = %s, want main", pull.Base.Ref)
	}
}
