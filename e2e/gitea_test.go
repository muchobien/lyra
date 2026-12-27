package e2e

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
)

type giteaPull struct {
	State     string `json:"state"`
	Title     string `json:"title"`
	HTMLURL   string `json:"html_url"`
	Merged    bool   `json:"merged"`
	Mergeable bool   `json:"mergeable"`
	Head      struct {
		Ref  string `json:"ref"`
		SHA  string `json:"sha"`
		Repo struct {
			FullName string `json:"full_name"`
		} `json:"repo"`
	} `json:"head"`
}

type giteaCombinedStatus struct {
	State    string `json:"state"`
	Statuses []struct {
		Context string `json:"context"`
		Status  string `json:"status"`
	} `json:"statuses"`
}

func TestGiteaAPI(test *testing.T) {
	srv := startServer(test, "127.0.0.1")
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/demo")
	remote := srv.url + "/acme/demo.git"
	src := newSource(test)
	push := func(branch string) {
		test.Helper()
		mustGit(test, src, "-c", "http.extraHeader=Authorization: Bearer "+token, "push", remote, branch)
	}
	get := func(path string, target any) {
		test.Helper()
		status, data := call(test, http.MethodGet, srv.url+"/api/v1/repos/acme/demo"+path, bearer(token), "")
		if status != http.StatusOK {
			test.Fatalf("GET %s: HTTP %d: %s", path, status, data)
		}
		if err := json.Unmarshal(data, target); err != nil {
			test.Fatalf("GET %s: %v: %s", path, err, data)
		}
	}

	commitFile(test, src, "README.md", "# Demo\n", "First commit")
	push("main")
	for _, branch := range []string{"one", "two", "three"} {
		mustGit(test, src, "switch", "-q", "-c", branch, "main")
		commitFile(test, src, "README.md", "# "+branch+"\n", "Change the title to "+branch)
		push(branch)
		lyraJSON(test, srv, token, &pullResult{}, "pr", "create", "-R", "acme/demo", "--head", branch, "--title", "Title "+branch)
	}
	lyraJSON(test, srv, token, &pullResult{}, "pr", "close", "-R", "acme/demo", "2")
	lyraJSON(test, srv, token, &pullResult{}, "pr", "merge", "-R", "acme/demo", "1", "--squash")
	lyraJSON(test, srv, token, &pullResult{}, "pr", "edit", "-R", "acme/demo", "2", "--title", "Title two, edited")

	for query, want := range map[string]string{
		"":                          "three",
		"?state=closed":             "two one",
		"?state=all&head=one":       "one",
		"?state=all&head=missing":   "",
		"?state=all&limit=1":        "two",
		"?state=all&limit=2&page=3": "",
	} {
		var pulls []giteaPull
		get("/pulls"+query, &pulls)
		heads := []string{}
		for _, pull := range pulls {
			heads = append(heads, pull.Head.Ref)
		}
		if found := strings.Join(heads, " "); found != want || pulls == nil {
			test.Errorf("pulls%s = %q, want %q", query, found, want)
		}
	}

	var merged, closed, conflicted giteaPull
	get("/pulls/1", &merged)
	if merged.State != "closed" || !merged.Merged || merged.Title != "Title one" || merged.HTMLURL != srv.url+"/acme/demo/pulls/1" || merged.Head.Repo.FullName != "acme/demo" {
		test.Errorf("merged pull request = %+v", merged)
	}
	get("/pulls/2", &closed)
	if closed.State != "closed" || closed.Merged || !closed.Mergeable {
		test.Errorf("closed pull request = %+v", closed)
	}
	get("/pulls/3", &conflicted)
	if conflicted.State != "open" || conflicted.Mergeable || conflicted.Head.SHA != mustGit(test, src, "rev-parse", "three") {
		test.Errorf("conflicted pull request = %+v", conflicted)
	}

	var status giteaCombinedStatus
	get("/commits/"+conflicted.Head.SHA+"/status", &status)
	if status.State != "pending" || status.Statuses == nil || len(status.Statuses) != 0 {
		test.Errorf("status of a commit without checks = %+v", status)
	}

	for path, want := range map[string]int{
		"/api/v1/repos/acme/demo/pulls/9":                        http.StatusNotFound,
		"/api/v1/repos/acme/missing/pulls":                       http.StatusNotFound,
		"/api/v1/repos/acme/demo/pulls?state=what":               http.StatusUnprocessableEntity,
		"/api/v1/repos/acme/demo/pulls?page=9223372036854775807": http.StatusUnprocessableEntity,
	} {
		if status, data := call(test, http.MethodGet, srv.url+path, bearer(token), ""); status != want {
			test.Errorf("GET %s: HTTP %d, want %d: %s", path, status, want, data)
		}
	}
	if status, data := call(test, http.MethodGet, srv.url+"/api/v1/repos/acme/demo/pulls", nil, ""); status != http.StatusUnauthorized {
		test.Errorf("pull requests without credentials: HTTP %d: %s", status, data)
	}
}
