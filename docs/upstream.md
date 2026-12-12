# GitHub upstreams

A repository can sync from a GitHub repository, its upstream, while staying a separate
repository: agents clone, push and open pull requests in Lyra, and nothing reaches GitHub
until it's promoted.

## Importing and setting an upstream

```sh
lyra repo create acme/api --upstream https://github.com/acme/api --token-file gh-token
```

imports the repository: the upstream is set and synced before the command returns, and the
repository isn't created when that fails. Its `.github/workflows` run in Lyra too, without the
secrets they have on GitHub; `lyra repo edit acme/api --workflows=false` turns them off. An existing repository gets one with:

```sh
lyra upstream set -R acme/api https://github.com/acme/api --token-file gh-token
lyra upstream sync -R acme/api
```

- **Token:** a fine-grained GitHub token limited to the repository, with read and write
  access to contents and pull requests. It's stored encrypted with the secrets key and never
  returned. Unlike Actions secrets, jobs never receive it.
  To have promoted commits show as yours and verified (see below), also grant the account
  permission **SSH signing keys: read and write** (the `admin:ssh_signing_key` scope on a
  classic token). Promoting commits that change `.github/workflows` also needs
  **Workflows: read and write** (the `workflow` scope); GitHub refuses the push without it.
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

## Promoting work to GitHub

Work always reaches GitHub as a GitHub pull request, never by pushing a synced branch:

```sh
lyra promote -R acme/api 12 --dry-run   # the commits that would be pushed; read access
lyra promote -R acme/api 12             # admin
lyra promote -R acme/api --branch agent/fix --base main --mode squash --title "Fix the parser"
```

1. The pull request's head (or `--branch`) is the source; its commits are those not on its
   Lyra base.
2. They're put on GitHub's copy of the base:
   - `--mode rebase` (default) replays each commit with `git merge-tree`, skipping commits
     that change nothing.
   - `--mode squash` makes one commit titled after the pull request.
   - `--mode branch` pushes the commits as they are, and only works when the source starts
     from commits GitHub has.

   Replayed commits keep their dates, are signed as described in
   [Who promoted commits come from](#who-promoted-commits-come-from), and are kept in
   `refs/promotions/<id>`.
3. The result is pushed to the GitHub branch of the same name, or `--target`, with
   `--force-with-lease`. The lease is the commit the last promotion pushed there, or no branch
   at all, so a branch someone else created or pushed to on GitHub is never overwritten; name
   Lyra branches the way the GitHub repository's rules expect.
4. The open GitHub pull request from that branch is found, and its title, description and
   base updated, or one is created, as a draft unless `--ready`. `--label`, `--assignee`
   (`@me` is the token's user) and `--reviewer` add to it; a failed promotion keeps them for
   `lyra promotion retry`. Images and videos attached in Lyra and linked from the description
   are uploaded to GitHub, once each, and the GitHub description links those copies.

Without `--expect <sha>`, `lyra promote` runs a dry run first and promotes the commit it
reports. The API requires `expect`, so a branch that moved after review is refused.

### Who promoted commits come from

Setting the upstream reads the token's GitHub user and adds Lyra's signing key (`lyra
signing-key`) to that user's SSH signing keys on GitHub, once for every upstream of the user.
Promoted commits are then authored and committed by that user, with their
`<id>+<login>@users.noreply.github.com` address, and signed with the key, so GitHub shows
them as the user's and **Verified**.
`lyra upstream set --email you@example.com` uses another address instead. It must be a
verified email of the user on GitHub, which Lyra checks, so the token also needs
**Email addresses: read** (`user:email` on a classic token). It's kept when omitted; pass the
noreply address to go back to it. A new upstream for the same user starts with the address
its other upstreams use.

`lyra upstream view` shows the user and key under `signer`. `github_key_id` is 0 when the
token may not add signing keys: add `public_key` as a **signing key** at GitHub's
Settings → SSH and GPG keys, or grant the permission and run `lyra upstream set` again, which
retries. Deleting the last upstream of a user removes the key from GitHub when Lyra added it.
An upstream whose key on GitHub isn't Lyra's, such as one set before upstreams shared a key,
gets Lyra's key the next time it's set, and its old key is removed from GitHub.

A token that can't read its user, such as a GitHub App's, leaves `signer` empty: promoted
commits keep their authors and are committed and signed by Lyra, which GitHub shows as
unverified. Setting a token for a different user adds the key to that user's account; remove
it from the previous account yourself when no other upstream uses it.

### Stacked pull requests

When a pull request's base is another Lyra branch rather than a synced one, that branch must
have been promoted. The GitHub pull request then targets the GitHub branch it was promoted to, and the commits
are replayed onto what was pushed there. After the base branch gets new commits, promote it
again before promoting the pull requests stacked on it; promoting the same pull request again
updates its GitHub branch and pull request.

A [Lyra stack](pull-requests.md#stacks) isn't linked as a stack on GitHub. Each pull request
in it is promoted on its own, bottom first, and becomes an ordinary GitHub pull request based on
the GitHub branch of the one below it. `lyra stack merge` refuses a stack whose base is synced
from GitHub; those reach it through promotion.

### After GitHub merges

Every sync also checks the GitHub pull request of each opened promotion. When it was merged,
the promotion becomes `merged` and its Lyra pull request is marked merged with GitHub's merge
commit, which sync has already brought into the tracked branch. Open Lyra pull requests based
on the merged one's branch are retargeted to its base (`pr.retargeted`). Their next promotion
leaves out the commits GitHub merged and moves their GitHub pull request to the same base.
A GitHub pull request closed without merging makes the promotion `closed`.

`lyra upstream set --interval 15m` syncs, and so checks promotions, every 15 minutes; it
doesn't run while Lyra is read-only.

### Failures

A promotion whose push or GitHub request fails is kept with its error and commit
(`lyra promotion view -R acme/api <id>`). After fixing the cause, `lyra promotion retry`
pushes the same commit and opens the pull request. Each step is recorded as
`promotion.pushed`, `promotion.opened` or `promotion.failed`.
