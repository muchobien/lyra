package e2e

import (
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

const deployWorkflow = `name: Deploy
on: workflow_dispatch
concurrency: ${{ vars.LOCK }}
jobs:
  deploy:
    runs-on: test
    steps:
      - run: echo started && until test -e "${{ vars.GATE }}"; do sleep 0.1; done
`

const branchWorkflow = `name: Branch
on: push
concurrency:
  group: ${{ github.workflow }}-${{ github.ref_name }}
  cancel-in-progress: ${{ github.ref_name != 'main' }}
jobs:
  build:
    runs-on: test
    steps:
      - run: echo started && until test -e "${{ vars.GATE }}"; do sleep 0.1; done
`

const uniqueWorkflow = `name: Unique
on: workflow_dispatch
concurrency:
  group: ${{ github.workflow }}-${{ github.head_ref || github.run_id }}
  cancel-in-progress: true
jobs:
  build:
    runs-on: gpu
    steps:
      - run: echo never
`

func TestConcurrency(test *testing.T) {
	srv := startServer(test, "127.0.0.1")
	token := adminToken(test, srv)
	createRepo(test, srv, token, "acme/demo")
	src := newSource(test)
	auth := "http.extraHeader=Authorization: Bearer " + token
	if err := os.MkdirAll(filepath.Join(src, ".forgejo", "workflows"), 0o755); err != nil {
		test.Fatal(err)
	}
	push := func(content, branch string) string {
		test.Helper()
		commitFile(test, src, ".forgejo/workflows/branch.yml", branchWorkflow+content, "Change "+branch)
		return mustGit(test, src, "-c", auth, "push", srv.url+"/acme/demo.git", "HEAD:"+branch)
	}
	view := func(number int) runResult {
		test.Helper()
		var result runResult
		lyraJSON(test, srv, token, &result, "run", "view", "-R", "acme/demo", strconv.Itoa(number))
		return result
	}
	dispatch := func(args ...string) runResult {
		test.Helper()
		var result runResult
		lyraJSON(test, srv, token, &result, append([]string{"workflow", "run", "-R", "acme/demo"}, args...)...)
		return result
	}
	running := func(number int) {
		test.Helper()
		eventually(test, "run "+strconv.Itoa(number)+" to start", func() bool {
			return strings.Contains(runLyra(test, srv, token, "run", "logs", "-R", "acme/demo", strconv.Itoa(number)).stdout, "started")
		})
	}
	finish := func(number int, status string) runResult {
		test.Helper()
		runLyra(test, srv, token, "run", "watch", "-R", "acme/demo", strconv.Itoa(number), "--timeout", "60s")
		run := view(number)
		if run.Status != status {
			test.Fatalf("run #%d: %s, want %s", number, run.Status, status)
		}
		return run
	}

	gate := filepath.Join(test.TempDir(), "gate")
	openGate := func() {
		test.Helper()
		if err := os.WriteFile(gate, nil, 0o644); err != nil {
			test.Fatal(err)
		}
	}
	for name, value := range map[string]string{"LOCK": "Production", "GATE": gate} {
		if result := runLyra(test, srv, token, "variable", "set", "-R", "acme/demo", name, "--body", value); result.code != 0 {
			test.Fatalf("variable set: %+v", result)
		}
	}
	commitFile(test, src, ".forgejo/workflows/deploy.yml", deployWorkflow, "Deploy")
	commitFile(test, src, ".forgejo/workflows/unique.yml", uniqueWorkflow, "Unique")
	hostRunner(test, srv, token)
	hostRunner(test, srv, token)

	if output := push("", "main"); !strings.Contains(output, "queued run #1 (Branch)") {
		test.Fatalf("push output: %s", output)
	}
	running(1)
	push("# two\n", "main")
	if second := view(2); second.Status != "waiting" || second.Group != "branch-main" {
		test.Fatalf("second run of the group: %+v", second.Run)
	}
	push("# three\n", "main")
	if first := view(1); first.Status != "running" {
		test.Fatalf("the running run without cancel-in-progress: %s", first.Status)
	}
	finish(2, "cancelled")
	openGate()
	first, third := finish(1, "success"), finish(3, "success")
	if third.StartedAt.Before(*first.StoppedAt) {
		test.Errorf("run #3 started at %s, before run #1 stopped at %s", third.StartedAt, first.StoppedAt)
	}
	os.Remove(gate)

	push("# four\n", "feature")
	running(4)
	push("# five\n", "feature")
	push("# six\n", "other")
	finish(4, "cancelled")
	running(5)
	running(6)
	stopped, started := view(4).Jobs[0].StoppedAt, view(5).StartedAt
	if stopped == nil || started.Before(*stopped) {
		test.Errorf("run #5 started at %s, before run #4's job stopped at %s", started, stopped)
	}
	for _, number := range []string{"5", "6"} {
		if result := runLyra(test, srv, token, "run", "cancel", "-R", "acme/demo", number); result.code != 0 {
			test.Fatalf("cancel: %+v", result)
		}
	}

	if deploy := dispatch("deploy.yml", "--ref", "main"); deploy.Number != 7 || deploy.Group != "production" {
		test.Fatalf("dispatched run: %+v", deploy.Run)
	}
	running(7)
	dispatch("deploy.yml", "--ref", "main")
	dispatch("deploy.yml", "--ref", "main")
	finish(8, "cancelled")
	if result := runLyra(test, srv, token, "run", "rerun", "-R", "acme/demo", "8"); result.code != 0 {
		test.Fatalf("rerun: %+v", result)
	}
	finish(9, "cancelled")
	openGate()
	deployed, rerun := finish(7, "success"), finish(8, "success")
	if rerun.StartedAt.Before(*deployed.StoppedAt) {
		test.Errorf("the rerun started at %s, before run #7 stopped at %s", rerun.StartedAt, deployed.StoppedAt)
	}

	if one, two := dispatch("unique.yml", "--ref", "main"), dispatch("unique.yml", "--ref", "main"); one.Group == two.Group || view(10).Status != "waiting" {
		test.Errorf("groups with github.run_id: %q and %q", one.Group, two.Group)
	}
}
