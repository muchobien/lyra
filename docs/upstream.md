# GitHub upstreams

A repository can sync from a GitHub repository, its upstream, while staying a separate
repository: agents clone, push and open pull requests in Lyra, and nothing reaches GitHub
until it's promoted.

## Importing and setting an upstream

```sh
lyra repo create acme/api --upstream https://github.com/acme/api --token-file gh-token
```

imports the repository: the upstream is set and synced before the command returns, and the
repository isn't created when that fails. An existing repository gets one with:

```sh
lyra upstream set -R acme/api https://github.com/acme/api --token-file gh-token
lyra upstream sync -R acme/api
```

- **Token:** a fine-grained GitHub token limited to the repository, with read and write
  access to contents and pull requests. It's stored encrypted with the secrets key and never
  returned. Unlike Actions secrets, jobs never receive it.
- **Host:** upstreams must live on `--github-url` (default `https://github.com`). Lyra talks
  to it only over that URL's scheme.
- **Scope:** setting, changing and removing the upstream needs `admin`. Syncing needs
  `write`; `--reset` needs `admin`.

## How a sync works

1. Every GitHub branch and tag is fetched into `refs/upstream/heads/*` and
   `refs/upstream/tags/*`. Clients can't see or push those refs.
2. The default branch and each tracked branch (`lyra upstream track <branch>`) are compared
   with their GitHub commit:

   | Lyra branch | Result |
   | --- | --- |
   | missing | `created` at the GitHub commit |
   | same commit | `unchanged` |
   | behind GitHub | `fast-forwarded` |
   | at GitHub's previous commit, which was force-pushed | `followed`; nothing of Lyra's is lost |
   | has commits GitHub doesn't | `diverged`, left alone; `--reset <branch>` moves it |
   | branch deleted on GitHub | `gone`; the Lyra branch stays |

3. Branches that moved are recorded as a `push` event with method `upstream`, which updates
   open pull requests on them and their conflict state, like any push. Sync queues no Actions
   runs and closes no issues. Each sync is recorded as `upstream.synced` with every branch's
   result.

The default branch and tracked branches only move by sync: pushes to them, deleting them and
merging pull requests into them are refused, so they stay equal to GitHub. Work reaches them
through a promotion instead. Branches that aren't tracked, including every agent branch, are
never touched. When a tracked
branch was force-pushed, branches built on its previous commit can be moved with
`git rebase --onto <branch> <previous> <agent-branch>`; the sync result has the previous commit.

`lyra upstream view` shows the last sync, its error, and how far each tracked branch is ahead
of and behind GitHub. A repository whose `HEAD` points at a missing branch, such as a new one,
takes GitHub's default branch on its first sync.
