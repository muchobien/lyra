package e2e

import (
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
