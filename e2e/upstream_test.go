package e2e

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestManagedRefs(test *testing.T) {
	srv := startServer(test, "127.0.0.1")
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/demo")
	auth := "http.extraHeader=Authorization: Bearer " + token
	remote := srv.url + "/acme/demo.git"
	src := newSource(test)
	commitFile(test, src, "README.md", "# Demo\n", "First commit")
	mustGit(test, src, "-c", auth, "push", "-q", remote, "main")
	for _, ref := range []string{"refs/upstream/heads/main", "refs/promotions/1"} {
		output, err := gitCommand(src, nil, "-c", auth, "push", remote, "main:"+ref)
		if err == nil || !strings.Contains(output, "hidden ref") {
			test.Errorf("push to %s: %v\n%s", ref, err, output)
		}
	}
}

type syncedBranch struct {
	Branch   string `json:"branch"`
	Result   string `json:"result"`
	Previous string `json:"previous"`
	Local    string `json:"local"`
	Upstream string `json:"upstream"`
}

type syncResult struct {
	DefaultBranch string         `json:"default_branch"`
	Branches      []syncedBranch `json:"branches"`
}

func syncResults(result syncResult) map[string]string {
	results := map[string]string{}
	for _, branch := range result.Branches {
		results[branch.Branch] = branch.Result
	}
	return results
}

func TestUpstreamImport(test *testing.T) {
	hub := startGitHub(test)
	github := hub.createRepo(test, "acme/api")
	srv := startServerWithGitHub(test, hub)
	token := adminToken(test, srv)
	team := newSource(test)
	mustGit(test, team, "checkout", "-q", "-b", "trunk")
	commitFile(test, team, "README.md", "# API\n", "m1")
	mustGit(test, team, "push", "-q", github, "trunk")
	mustGit(test, "", "--git-dir", github, "symbolic-ref", "HEAD", "refs/heads/trunk")
	mustGit(test, team, "tag", "-a", "v1", "-m", "v1")
	mustGit(test, team, "push", "-q", github, "v1")
	if result := runLyra(test, srv, token, "owner", "create", "acme"); result.code != 0 {
		test.Fatalf("owner create: %+v", result)
	}
	tokenFile := filepath.Join(test.TempDir(), "token")
	badFile := filepath.Join(test.TempDir(), "bad")
	if err := os.WriteFile(tokenFile, []byte(githubToken), 0o600); err != nil {
		test.Fatal(err)
	}
	if err := os.WriteFile(badFile, []byte("wrong"), 0o600); err != nil {
		test.Fatal(err)
	}
	failed := runLyra(test, srv, token, "repo", "create", "acme/api", "--upstream", hub.url+"/acme/api", "--token-file", badFile)
	if failed.code != 1 || !strings.Contains(failed.stderr, "wasn't created") {
		test.Errorf("import with a bad token: %+v", failed)
	}
	if result := runLyra(test, srv, token, "repo", "view", "acme/api"); result.code != 1 {
		test.Errorf("repository exists after a failed import: %+v", result)
	}
	var repo struct {
		DefaultBranch string `json:"default_branch"`
		Branches      []struct {
			Name string `json:"name"`
			SHA  string `json:"sha"`
		} `json:"branches"`
	}
	hub.mutex.Lock()
	hub.keysForbidden = true
	hub.mutex.Unlock()
	lyraJSON(test, srv, token, &repo, "repo", "create", "acme/api", "--upstream", hub.url+"/acme/api", "--token-file", tokenFile)
	if repo.DefaultBranch != "trunk" || len(repo.Branches) != 1 || repo.Branches[0].SHA != mustGit(test, team, "rev-parse", "trunk") {
		test.Errorf("imported repository = %+v", repo)
	}
	if tags := runLyra(test, srv, token, "tag", "list", "-R", "acme/api"); !strings.Contains(tags.stdout, "[]") {
		test.Errorf("imported tags are visible: %s", tags.stdout)
	}

	var view struct {
		Signer struct {
			Login     string `json:"login"`
			Email     string `json:"email"`
			PublicKey string `json:"public_key"`
			GitHubKey int64  `json:"github_key_id"`
		} `json:"signer"`
	}
	var lyraKey struct {
		PublicKey string `json:"public_key"`
	}
	lyraJSON(test, srv, token, &lyraKey, "signing-key")
	lyraJSON(test, srv, token, &view, "upstream", "view", "-R", "acme/api")
	if view.Signer.Login != githubLogin || view.Signer.Email != githubEmail || view.Signer.GitHubKey != 0 ||
		view.Signer.PublicKey != lyraKey.PublicKey {
		test.Errorf("signer when GitHub refuses the key = %+v", view.Signer)
	}
	hub.mutex.Lock()
	hub.keysForbidden = false
	hub.mutex.Unlock()
	lyraJSON(test, srv, token, &view, "upstream", "set", "-R", "acme/api", hub.url+"/acme/api")
	if view.Signer.GitHubKey != 1 || hub.allowedSigners() != githubEmail+` namespaces="git" `+view.Signer.PublicKey+"\n" {
		test.Errorf("signer after setting the upstream again = %+v, GitHub has %q", view.Signer, hub.allowedSigners())
	}
	if result := runLyra(test, srv, token, "upstream", "set", "-R", "acme/api", hub.url+"/acme/api", "--email", "old@example.com"); result.code != 1 || !strings.Contains(result.stderr, "old@example.com isn't a verified email of octo") {
		test.Errorf("set an unverified email: %+v", result)
	}
	lyraJSON(test, srv, token, &view, "upstream", "set", "-R", "acme/api", hub.url+"/acme/api", "--email", "octo@example.com")
	if view.Signer.Email != "octo@example.com" {
		test.Errorf("signer email after --email = %q", view.Signer.Email)
	}
	lyraJSON(test, srv, token, &view, "upstream", "set", "-R", "acme/api", hub.url+"/acme/api")
	if view.Signer.Email != "octo@example.com" {
		test.Errorf("signer email after setting without --email = %q", view.Signer.Email)
	}
	hub.createRepo(test, "acme/web")
	lyraJSON(test, srv, token, &struct{}{}, "repo", "create", "acme/web")
	other := view
	lyraJSON(test, srv, token, &other, "upstream", "set", "-R", "acme/web", hub.url+"/acme/web", "--token-file", tokenFile)
	if other.Signer != view.Signer || strings.Count(hub.allowedSigners(), "\n") != 1 {
		test.Errorf("second upstream's signer = %+v, want %+v; GitHub has %q", other.Signer, view.Signer, hub.allowedSigners())
	}
	lyraJSON(test, srv, token, &view, "upstream", "set", "-R", "acme/api", hub.url+"/acme/api", "--email", githubEmail)
	if view.Signer.Email != githubEmail {
		test.Errorf("signer email after going back to noreply = %q", view.Signer.Email)
	}
	lyraJSON(test, srv, token, &struct{}{}, "upstream", "delete", "-R", "acme/api", "--yes")
	if strings.Count(hub.allowedSigners(), "\n") != 1 {
		test.Errorf("GitHub lost the signing key acme/web uses: %q", hub.allowedSigners())
	}
	lyraJSON(test, srv, token, &struct{}{}, "upstream", "delete", "-R", "acme/web", "--yes")
	if signers := hub.allowedSigners(); signers != "" {
		test.Errorf("GitHub keeps the signing key after delete: %q", signers)
	}
}

func TestUpstreamSync(test *testing.T) {
	hub := startGitHub(test)
	github := hub.createRepo(test, "acme/api")
	srv := startServerWithGitHub(test, hub)
	token := adminToken(test, srv)
	writer := createToken(test, srv, `{"name":"agent","scope":"write","repos":["acme/api"]}`)
	createRepo(test, srv, token, "acme/api")
	auth := "http.extraHeader=Authorization: Bearer " + token
	remote := srv.url + "/acme/api.git"

	team := newSource(test)
	commitFile(test, team, "README.md", "# API\n", "m1")
	commitFile(test, team, "a.txt", "a\n", "m2")
	mustGit(test, team, "push", "-q", github, "main")
	mustGit(test, team, "checkout", "-q", "-b", "feat/pay")
	commitFile(test, team, "pay.txt", "p1\n", "p1")
	mustGit(test, team, "push", "-q", github, "feat/pay")
	mustGit(test, team, "checkout", "-q", "main")

	tokenFile := filepath.Join(test.TempDir(), "token")
	if err := os.WriteFile(tokenFile, []byte(githubToken+"\n"), 0o600); err != nil {
		test.Fatal(err)
	}
	for _, check := range []struct {
		args []string
		want string
	}{
		{[]string{"upstream", "set", "-R", "acme/api", "https://gitlab.com/acme/api"}, "the upstream must be " + hub.url},
		{[]string{"upstream", "set", "-R", "acme/api", hub.url + "/acme/api"}, "a token is required"},
		{[]string{"upstream", "sync", "-R", "acme/api"}, "acme/api has no upstream"},
	} {
		if result := runLyra(test, srv, token, check.args...); result.code != 1 || !strings.Contains(result.stderr, check.want) {
			test.Errorf("lyra %s: exit %d %s", strings.Join(check.args, " "), result.code, result.stderr)
		}
	}
	if result := runLyra(test, srv, writer, "upstream", "set", "-R", "acme/api", hub.url+"/acme/api", "--token-file", tokenFile); result.code != 1 || !strings.Contains(result.stderr, "lacks admin") {
		test.Errorf("writer set upstream: %+v", result)
	}
	set := runLyra(test, srv, token, "upstream", "set", "-R", "acme/api", hub.url+"/acme/api", "--token-file", tokenFile)
	if set.code != 0 || strings.Contains(set.stdout, githubToken) {
		test.Fatalf("upstream set: %+v", set)
	}

	var synced syncResult
	lyraJSON(test, srv, writer, &synced, "upstream", "sync", "-R", "acme/api")
	if synced.DefaultBranch != "main" || syncResults(synced)["main"] != "created" || len(synced.Branches) != 1 {
		test.Errorf("first sync = %+v", synced)
	}
	teamMain := mustGit(test, team, "rev-parse", "main")
	if got := strings.Fields(mustGit(test, team, "-c", auth, "ls-remote", remote, "refs/heads/main") + " none")[0]; got != teamMain {
		test.Errorf("Lyra main = %s, want %s", got, teamMain)
	}
	if refs := mustGit(test, team, "-c", auth, "ls-remote", remote); strings.Contains(refs, "refs/upstream") {
		test.Errorf("ls-remote shows upstream refs:\n%s", refs)
	}

	agent := filepath.Join(test.TempDir(), "agent")
	mustGit(test, "", "-c", auth, "clone", "-q", remote, agent)
	mustGit(test, agent, "checkout", "-q", "-b", "agent/x")
	commitFile(test, agent, "x.txt", "x\n", "a1")
	mustGit(test, agent, "-c", auth, "push", "-q", "origin", "agent/x")
	agentTip := mustGit(test, agent, "rev-parse", "HEAD")

	commitFile(test, team, "b.txt", "b\n", "m3")
	mustGit(test, team, "push", "-q", github, "main")
	lyraJSON(test, srv, writer, &synced, "upstream", "sync", "-R", "acme/api")
	if branch := synced.Branches[0]; branch.Result != "fast-forwarded" || branch.Previous != teamMain || branch.Local != mustGit(test, team, "rev-parse", "main") {
		test.Errorf("fast-forward = %+v", branch)
	}

	lyraJSON(test, srv, token, &struct{}{}, "upstream", "track", "-R", "acme/api", "feat/pay")
	lyraJSON(test, srv, writer, &synced, "upstream", "sync", "-R", "acme/api")
	if results := syncResults(synced); results["main"] != "unchanged" || results["feat/pay"] != "created" {
		test.Errorf("track feat/pay = %+v", synced)
	}

	mustGit(test, team, "checkout", "-q", "feat/pay")
	mustGit(test, team, "rebase", "-q", "main")
	mustGit(test, team, "push", "-q", "--force", github, "feat/pay")
	mustGit(test, team, "checkout", "-q", "main")
	lyraJSON(test, srv, writer, &synced, "upstream", "sync", "-R", "acme/api")
	if results := syncResults(synced); results["feat/pay"] != "followed" {
		test.Errorf("force-pushed feat/pay = %+v", synced)
	}

	if output, err := gitCommand(agent, nil, "-c", auth, "push", "origin", "+agent/x:main"); err == nil || !strings.Contains(output, "main is synced from GitHub") {
		test.Errorf("push to a tracked branch: %v\n%s", err, output)
	}
	lyraJSON(test, srv, writer, &struct{}{}, "pr", "create", "-R", "acme/api", "--head", "agent/x", "--title", "Agent work")
	if result := runLyra(test, srv, token, "pr", "merge", "-R", "acme/api", "1", "--squash"); result.code != 1 || !strings.Contains(result.stderr, "main is synced from GitHub") {
		test.Errorf("merge into a tracked branch: %+v", result)
	}

	mustGit(test, agent, "checkout", "-q", "-b", "release")
	commitFile(test, agent, "local.txt", "x1\n", "x1")
	mustGit(test, agent, "-c", auth, "push", "-q", "origin", "release")
	localRelease := mustGit(test, agent, "rev-parse", "HEAD")
	mustGit(test, team, "checkout", "-q", "-b", "release")
	commitFile(test, team, "c.txt", "c\n", "r1")
	mustGit(test, team, "push", "-q", github, "release")
	mustGit(test, team, "checkout", "-q", "main")
	lyraJSON(test, srv, token, &struct{}{}, "upstream", "track", "-R", "acme/api", "release")
	lyraJSON(test, srv, writer, &synced, "upstream", "sync", "-R", "acme/api")
	if branch := synced.Branches[2]; branch.Branch != "release" || branch.Result != "diverged" || branch.Local != localRelease {
		test.Errorf("diverged = %+v", synced.Branches)
	}
	var view struct {
		Branches []struct {
			Branch string `json:"branch"`
			Ahead  int    `json:"ahead"`
			Behind int    `json:"behind"`
		} `json:"branches"`
		SyncedAt *string `json:"synced_at"`
	}
	lyraJSON(test, srv, writer, &view, "upstream", "view", "-R", "acme/api")
	if view.SyncedAt == nil || len(view.Branches) != 3 || view.Branches[2].Ahead != 2 || view.Branches[2].Behind != 2 {
		test.Errorf("upstream view = %+v", view)
	}
	if result := runLyra(test, srv, writer, "upstream", "sync", "-R", "acme/api", "--reset", "release"); result.code != 1 || !strings.Contains(result.stderr, "needs admin") {
		test.Errorf("writer reset: %+v", result)
	}
	lyraJSON(test, srv, token, &synced, "upstream", "sync", "-R", "acme/api", "--reset", "release")
	if branch := synced.Branches[2]; branch.Result != "reset" || branch.Previous != localRelease {
		test.Errorf("reset = %+v", branch)
	}
	if got := strings.Fields(mustGit(test, team, "-c", auth, "ls-remote", remote, "refs/heads/agent/x"))[0]; got != agentTip {
		test.Errorf("agent/x moved to %s, want %s", got, agentTip)
	}

	var events []struct {
		Action string `json:"action"`
		Data   struct {
			Method string `json:"method"`
		} `json:"data"`
	}
	lyraJSON(test, srv, token, &events, "event", "list", "--repo", "acme/api")
	actions := map[string]int{}
	for _, event := range events {
		actions[event.Action+":"+event.Data.Method]++
	}
	if actions["upstream.synced:"] != 6 || actions["push:upstream"] != 5 || actions["upstream.set:"] != 3 {
		test.Errorf("events = %v", actions)
	}

	badToken := filepath.Join(test.TempDir(), "bad")
	if err := os.WriteFile(badToken, []byte("wrong"), 0o600); err != nil {
		test.Fatal(err)
	}
	lyraJSON(test, srv, token, &struct{}{}, "upstream", "set", "-R", "acme/api", hub.url+"/acme/api", "--token-file", badToken)
	if result := runLyra(test, srv, token, "upstream", "sync", "-R", "acme/api"); result.code != 1 || strings.Contains(result.stderr, "wrong") {
		test.Errorf("sync with a bad token: %+v", result)
	}
	var failed struct {
		SyncError string   `json:"sync_error"`
		Tracked   []string `json:"tracked"`
	}
	lyraJSON(test, srv, token, &failed, "upstream", "view", "-R", "acme/api")
	if failed.SyncError == "" || strings.Join(failed.Tracked, ",") != "feat/pay,release" {
		test.Errorf("view after a failed sync = %+v", failed)
	}
	lyraJSON(test, srv, token, &struct{}{}, "upstream", "delete", "-R", "acme/api", "--yes")
	if result := runLyra(test, srv, token, "upstream", "view", "-R", "acme/api"); result.code != 1 {
		test.Errorf("view after delete: %+v", result)
	}
}
