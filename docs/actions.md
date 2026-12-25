# Actions

Lyra serves the Forgejo runner protocol (ConnectRPC, `runner.v1`) at `/api/actions/`, for
`forgejo-runner` 13.

## Runners

Runners authenticate with their own uuid and token, not with the tailnet header or Lyra
tokens. Managing runners needs an unrestricted admin token.

- **`lyra runner create`** prints a uuid and token, shown once, for a `server.connections`
  entry in the runner's config file. Many processes can share that runner, such as
  `forgejo-runner one-job` in a fresh pod per job.
- **Registration tokens** (`lyra runner token create`) work with `forgejo-runner register`,
  including `--ephemeral`, and can register any number of runners until they're deleted.
- **Labels and version** come from the runner's `Declare` call when it starts.
- `--actions-url` is the URL runners reach Lyra at, such as an in-cluster service address.

## Triggers

Workflows live in `.forgejo/workflows/`, or `.github/workflows/` when the first doesn't
exist. `lyra repo edit <repo> --workflows=false` (admin) turns them off for a repository:
nothing queues runs and `lyra workflow run` is refused, like in an
[actions owner's](#hosting-actions) repositories. `--workflows` turns them back on.

- **`push`:** with `branches`, `tags`, `paths` and their `-ignore` forms. The pusher sees
  `lyra: queued run #N (<workflow>)`.
- **`pull_request`:** opening, reopening and pushing to a pull request, with `types`
  (default `opened`, `synchronize`, `reopened`), `branches` (the base) and `paths` (the
  files the pull request changes). The workflow file comes from the head commit, and
  `github.ref` is `refs/pull/<n>/head`, with `head_ref`, `base_ref` and
  `github.event.pull_request`.
- **`workflow_dispatch`:** `lyra workflow run`. Jobs read `${{ inputs.name }}`.
- **`release`:** publishing a release queues `on: release` workflows from the tag's commit.
  `published`, `released` (not a prerelease) and `prereleased` are understood.
- **`schedule`:** every minute, Lyra checks the default branch's workflows for `cron`
  entries due that minute (UTC, five fields) and queues them as actor `lyra`. A restart
  within the same minute can queue a schedule twice.

## Jobs

- **Scheduling:** jobs are split and matrices expanded with the runner's own parser. A
  runner gets the oldest waiting job whose `runs-on` labels it all has.
- **Needs:** a job waits for the jobs it needs and gets their outputs and results. If one
  didn't succeed, the job is skipped without reaching a runner, unless it has an `if:`.
- **Concurrency:** a workflow's `concurrency` puts its runs in a group, within the repository;
  names ignore case and can use the `github`, `inputs` and `vars` contexts. One run of a group
  runs at a time and one waits: a new run, or a rerun, cancels the one waiting, and with
  `cancel-in-progress: true` the one running too, then starts once its runner has stopped.
  `concurrency_group` in `lyra run view` is the group. `concurrency` on a job is ignored.
- **Job token:** `github.token` (also `secrets.GITHUB_TOKEN`) works while the job runs, with
  `write` access to its own repository only: for Git over HTTPS, the API and the `lyra` CLI.
  Writes are recorded as `job:<repo>#<run>`.
- **Secrets and variables:** jobs get the repository's secrets as `secrets.NAME` (masked in
  logs by the runner) and variables as `vars.NAME`. Secrets are encrypted with AES-256-GCM
  using the secrets key; their values are never returned, and managing them needs `admin`.
  Names are upper-cased and can't start with `GITHUB_`, `FORGEJO_` or `GITEA_`. Changing the
  key makes existing secrets unreadable, and jobs that use them fail with
  `lyra: the job couldn't start`.
- **Short `uses:` names** resolve against `--default-actions-url`
  (default `https://data.forgejo.org`). See [Hosting actions](#hosting-actions) to resolve
  them against Lyra.
- **Logs** are kept in the database while a job runs, then stored as one object per job
  attempt.
- **Dead runners:** a running job whose runner hasn't reported for `--job-stale-after`
  (default 10m) fails with a `lyra: the runner stopped reporting` log line.
- **Retention:** finished runs and their logs are deleted after `--actions-retention`
  (default 90 days; 0 keeps them).
- **Cancel** stops waiting jobs at once; runners stop running ones on their next report.
  `rerun --failed` reruns jobs that didn't succeed and the jobs that need them.
- **Events:** `run.queued`, `job.completed`, `run.completed` (with the result) and
  `run.cancelled`.

## Artifacts

Jobs pass files to later jobs, and keep build outputs, with the v4 artifact actions. Use
Forgejo's builds of them, `https://code.forgejo.org/forgejo/upload-artifact@v4` and
`https://code.forgejo.org/forgejo/download-artifact@v4`: upstream `actions/upload-artifact`
and `actions/download-artifact` from v4 refuse to run on servers other than github.com.

- **Protocol:** Lyra serves the artifact service at
  `/twirp/github.actions.results.api.v1.ArtifactService/` on the address the runner reaches it
  at. Each job gets a runtime token (`ACTIONS_RUNTIME_TOKEN`), signed with a key derived from
  the secrets key, that works for its own run while the job runs. Upload and download URLs are
  signed the same way and expire after an hour.
- **Names** are unique within a run. A rerun of the job that uploaded an artifact replaces it;
  another job uploading the same name fails.
- **Storage:** each artifact is one zip in [storage](operations.md#storage), included in
  backups and `admin storage-check`.
- **Reading them:** `lyra run artifacts` lists a run's artifacts, `lyra run download` saves
  one as `<name>.zip` and checks its sha256, and the run page links each one.
- **Retention:** artifacts are deleted with their run, or earlier when the upload sets
  `retention-days`. Uploads that aren't finalized within a day are deleted.

## Checks

`lyra pr view` includes `checks`, and `lyra pr checks` prints them alone: the jobs of the
latest run of each workflow and event for the pull request's head commit, with a `state` of
`none`, `pending`, `success` or `failure`.

- When a run finishes and none is left pending for that commit, Lyra records `pr.checks` on
  the pull request, so `lyra pr wait --for checks` returns.
- When no workflow ran for the head at all, `lyra pr wait --for checks` returns at once with
  state `none`.
- The branch rule `--require-checks` blocks merging until the state is `success`.

## Hosting actions

`--actions-owners` (`LYRA_ACTIONS_OWNERS`, comma-separated, default none) names owners
whose repositories hold actions, such as `actions` for [mirrors](upstream.md) of GitHub's:

- **Anonymous clones:** anyone can clone and fetch their repositories over Git HTTP,
  because the runner clones actions without credentials. Pushes, the API and the web UI
  still need [authentication](authentication.md).
- **No workflows:** pushes, merges, pull requests, releases and schedules in their
  repositories queue no runs, so a mirrored action's own `.github/workflows` don't run.
  `lyra workflow run` is refused.

To fetch short `uses:` names from Lyra, set `--default-actions-url` to the URL runners reach
Lyra at, such as `http://lyra.lyra.svc.cluster.local:8080`, and keep each action at the
same `owner/name` as upstream: `uses: actions/checkout@v4` then clones
`actions/checkout` from Lyra at `v4`.
