# Issues and pull requests

Issues and pull requests share one number sequence per repository. Assignees are logins,
agent names or machine names; `@me` is the `Lyra-Agent` name when one is set, otherwise the
login, `@owner` is always the login, so an agent can assign its work to the person it works
for, and `@machine` is the `Lyra-Machine` name.
Labels must exist before they are applied. Every write returns the `event_id` it recorded.

## Claims

`lyra issue claim <n>` marks an open issue as being worked on, so two sessions don't start the
same task. While the claim is live, claiming it again is refused with a 409 that names the
holder, also for the machine that holds it.

- **Holder:** the login and [machine](authentication.md#agents-sessions-and-machines) that
  claimed it. Any session on that machine can renew or release it. The agent, session and
  [chat](authentication.md#agents-sessions-and-machines) are recorded, and a renewal from a
  chat replaces the recorded one.
- **State:** `running`, or `waiting` when it needs a person, with an optional `--note` that says
  what for. `lyra issue claim <n> --renew --state waiting --note "…"` changes them.
- **Expiry:** a claim that isn't renewed within its `--ttl` (15 minutes by default) becomes
  `stale`. Lyra records that once, as `issue.claim_expired`, and never restarts anything. Anyone
  can claim a stale issue; until then its holder can bring the claim back with `--renew`.
- **Release:** closing the issue releases it, and so does `lyra issue release <n>`. Releasing
  another machine's claim needs `--force`. With `--reason`, the issue shows that the work
  couldn't start and why, and `issue.start_failed` is recorded instead of `issue.released`.

An issue's `claim` field holds all of it, and `lyra issue list --claim none|running|waiting|stale`
filters by it. Pull requests have no claims.

## Starting an issue on a machine

An open issue assigned to exactly one machine has a **Start on …** button in the web UI. It
asks that machine to start the work, and every press needs a
[passkey](authentication.md#passkeys). A machine is an assignee that has already written to Lyra
under that [machine name](authentication.md#agents-sessions-and-machines); other assignees don't
count.

- **Agent, model and effort:** can be chosen before pressing Start, from the ones the machine
  reports. `lyra machine watch` reports the agents of its Orca that are signed in, when it starts
  and every hour. Without a choice, and for issues that start by themselves, it's Claude with
  Orca's defaults.
- **What is signed:** one request, for that issue, machine, title, text, agent, model and effort.
  If the issue changed after the page was read, or the machine no longer offers that agent or
  model, the request is refused (HTTP 409). The page can show the
  exact text, which includes HTML and comments that rendered Markdown leaves out; it's open when
  the text may contain some.
- **Answering it:** the request is recorded as `issue.start_requested`, with its id in `start`
  and in the issue's `start` field. `lyra machine watch`, running on that
  machine, answers it by starting the work as a chat in [Orca](https://www.onorca.dev); its
  `--help` has the rules. Another program can answer with `lyra issue claim <n> --start <id>`,
  and start the work with the title and text that command returns. Only one claim can use a
  request, and only from the machine it's for. The server itself doesn't start anything.
- **Expiry:** a request that nobody claims within 10 minutes expires. Closing the issue, or
  changing its title, text or assignees, cancels it, and a new request replaces it.
- **Failing:** `lyra issue release <n> --reason "…"` shows the reason on the issue and
  [notifies](notifications.md).

## Messages to the chat that works on an issue

While a [chat](authentication.md#agents-sessions-and-machines) holds an issue's claim, the web UI
can send it a message or stop it. Both need a [passkey](authentication.md#passkeys), because the
chat treats them as the user's own words; a comment on the issue isn't sent to it.

- **Message:** the chat reads it after its current turn.
- **Stop:** asks the chat to end its work at once, and releases the claim. The chat and its files
  stay. A stopped issue doesn't start again by itself.
- **Open questions:** a chat that waits for an answer reads either one after it's answered.
- **What is signed:** one message, with its text, for that issue and chat. It's refused (HTTP 409)
  when another chat holds the claim, or while an earlier message waits; Stop replaces that one.
- **Delivery:** `lyra machine watch` on the chat's machine sends it. The issue's `message` field
  is `waiting`, then `sent`, or `failed` with the reason. After 10 minutes without an answer from
  the machine it's `expired`. Another program can take a message with
  `PUT …/issues/<n>/message` and deliver it itself. Each one can be taken once.
- **Events:** `issue.message_requested`, which includes the text, `issue.message_sent` and
  `issue.message_failed`.

## Asking an agent about a pull request or a run

The web UI offers to ask an agent for a review of an open pull request, to resolve its conflicts,
or to fix a failed run. The dialog shows the task, which can be edited, and the machine, agent and
model. Confirming with a [passkey](authentication.md#passkeys) opens an issue in the machine's
inbox, the repository its `lyra machine watch` follows, and starts it as above. The report arrives
there as a comment.

- **Which machines:** the ones that report a checkout whose `origin` is that repository on Lyra.
  Without any, the buttons aren't shown. `GET /api/machines` lists them.
- **One step:** the issue and its start request are created together, so nothing is left behind
  when the passkey isn't confirmed.
- **Reviews:** an agent with the same name as the pull request's author can't approve it or
  request changes, so the task asks for a comment review. The chat that opened the pull request
  [is told about it](#feedback-for-the-chat-that-opened-it).

## Pull requests

A pull request proposes a branch (`--head`) for another branch in the same repository
(`--base`, by default the default branch). Lyra keeps `refs/pull/<number>/head` at its
latest commit, so its commits stay available after the branch is deleted. Reopening syncs
it with its head branch, and is refused if that branch was deleted.

`lyra pr diff` prints the unified diff against the merge base, and `--files` lists the
changed files as JSON.

## Stacks

A pull request whose base is another open pull request's head branch is stacked on it, so
an agent can build on work that hasn't merged yet with `lyra pr create --base <branch>`.
A stack is every open pull request linked that way: the bottom one is based on a branch no
open pull request proposes (the trunk), and each one has at most one stacked on it. Creating
or reopening a second pull request on a branch that already has one is refused (HTTP 409)
with the head branch at the top of the stack, which is the one to build on instead.

`lyra stack view` and `stack` in `lyra pr view` list the stack bottom first, each pull
request after the one it's based on, with its checks, conflicts and the reasons it can't be
merged into its base now.

`lyra stack merge <number>` merges that pull request and every one below it into the
bottom one's base, bottom first:

- Each one becomes its own squash commit, as with `lyra pr merge --squash`, counted from
  the head of the one below it, and the base branch moves once, to the last commit.
- Every pull request must pass the base branch's rules, and any conflict or block merges
  none (HTTP 409). Only squash merges are possible.
- Pull requests stacked above the merged ones are retargeted to the base.

## How pushes update them

- A push to an open pull request's head branch updates it (`pr.synchronized`).
- When an open pull request's head commit becomes part of its base branch, it is marked
  merged (`pr.merged`, method `push`).
- A push to an open pull request's head or base branch checks whether they still merge
  cleanly. When they stop, Lyra records `pr.conflicted` with the conflicting files, sets
  `conflicted` on the pull request, and the push prints them. It records it again only after
  a later push merges cleanly.
- Commits pushed to the default branch close the issues they reference with `close`,
  `closes`, `closed`, `fix`, `fixes`, `fixed`, `resolve`, `resolves` or `resolved` followed
  by `#<number>`. So does merging a pull request whose title or body references them.
- When a pull request is merged, open pull requests based on its head branch are retargeted to
  its base (`pr.retargeted`), and the push prints them. Their branches aren't changed: each
  records the merged head as `fork_sha`, and its diff, commits, conflict check and squash
  merge count from the last commit it shares with that head, until the branch is rebased
  onto or merges its new base.
  `merge.merge_base` in `lyra pr view` is the commit they count from.

## Merging

`lyra pr merge` merges from Lyra:

- **`--ff`** moves the base branch to the head commit. Only possible when the base hasn't
  moved since the branch was made.
- **`--squash`** writes one commit on top of the base, signed by Lyra.
  - Its tree comes from `git merge-tree`, and conflicts are refused.
  - The author is the author of the pull request's first commit. Other authors get
    `Co-authored-by` trailers.
  - The committer is `Lyra <lyra@<host>>`.
  - The message is the title with `(#<number>)`, then the body.
- **Safety:** the base branch is updated only if it hasn't moved since Lyra read it.
  `--match-head-commit SHA` refuses the merge if the head branch is no longer at the commit
  you reviewed. Conflicts and moved branches return HTTP 409.
- **Afterwards:** a merge records the same events as a push, retargets open pull requests
  based on the head branch to the base before `--delete-branch` deletes it, and closes issues
  referenced in the pull request or the squash message.

`lyra pr view` includes `merge`, with the current head and base commits, `fast_forward`, the
`conflicts`, the `methods` the branch rules allow, and the reasons the merge is `blocked`.

## Reviews and line comments

- `lyra pr review` records `approved`, `changes_requested` or `commented` against the pull
  request's current head commit, with optional line comments.
- A line comment names a file and a line in the head version (`side` `new`) or the base
  version (`old`). The line must be in the pull request's diff.
- When a later push changes the file, its `new`-side comments are marked `outdated`.
- `lyra pr view` lists `reviews`, each with its line comments, and every comment with its
  `path`, `line`, `side` and `commit_sha`.
- Each review is recorded as `pr.review`, and each line comment as `pr.comment` with its
  position.

## Feedback for the chat that opened it

A pull request records the [machine and chat](authentication.md#agents-sessions-and-machines)
that opened it. When another chat or a person reviews it without approving it, the checks of its
head fail, or it stops merging cleanly, `lyra machine watch` on that machine tells the chat where
to look, so it can push a fix. The notice has no text from the pull request and says that it isn't
an approval from the user. `lyra machine watch --help` has the rules and the limit.

## Sending a review to the agent

A review with text or line comments, on an open pull request that was opened from a machine, has a
button to send it to the agent. The dialog shows the exact text, which can be edited, and sending
it needs a [passkey](authentication.md#passkeys), because the chat treats it as the user's own words.

- **Who gets it:** the chat that opened the pull request, also when it had finished or was closed.
  When it can't continue, or none was recorded, a new Claude chat on the same machine gets it. That
  needs a checkout there whose `origin` is that repository on Lyra. It opens in the worktree that has
  the branch, or in a new one. Later reviews of the pull request go to it too, and so does the
  [automatic feedback](#feedback-for-the-chat-that-opened-it).
- **What the agent may do:** commit and push to the pull request's branch without force, and
  comment. The message tells it not to merge or open another pull request.
- **What is signed:** one review and its text, for that pull request. It's refused (HTTP 409) while
  another review of the pull request waits.
- **Delivery:** as with [messages](#messages-to-the-chat-that-works-on-an-issue), through the pull
  request's `message` field and `PUT …/pulls/<n>/message`. The page says whether it was sent, or why
  not, and a failure is also [notified](notifications.md#what-is-sent). Closing or merging the pull
  request cancels a review that waits.
- **Events:** `pr.message_requested`, which includes the text, `pr.message_sent` and
  `pr.message_failed`.

## Branch rules

Rules apply to branches whose name matches a glob (`main`, `release/*`). When several match,
the strictest combination applies. Rules apply to admins and the tailnet identity too.
Managing rules needs `admin`, and each change is recorded as `rule.set` or `rule.delete`.

- **Protection:** a branch matching a rule can't have its history rewritten or be deleted
  (also through `pr merge --delete-branch`), unless every matching rule allows it with
  `--allow-force-push` or `--allow-deletion`.
- **`--require-signed`:** every commit a push adds to a matching branch must be `verified`,
  or the `pre-receive` hook refuses the push.
  - On an existing branch, the added commits are those not reachable from the old tip.
  - A push that creates a matching branch checks its whole history.
  - Merges are refused while the pull request has an unverified commit, with squash too, so
    Lyra's signature can't stand in for an unsigned commit.
- **`--require-approval`:** a pull request can be merged only after someone other than its
  author approves its current head commit. A new push needs a new approval, and no
  reviewer's latest review may request changes. The author is the same login and agent
  name, so the user approving an agent's pull request counts.
- **`--require-checks`:** the pull request's [checks](actions.md#checks) must be `success`.
- **`--merge-methods`:** limits how pull requests into a matching branch can be merged.

## Gitea-compatible API

Tools that find a branch's pull request on a Gitea server from the Git remote, such as Orca,
can read it from Lyra. These endpoints answer in Gitea's format and need the `read` scope:

- `GET /api/v1/repos/{owner}/{repo}/pulls` lists pull requests, last updated first, 50 per page
  at most. `state` is `open` (the default), `closed`, which includes merged ones, or `all`.
  `head` keeps those from one branch, and `page` and `limit` choose the page.
- `GET /api/v1/repos/{owner}/{repo}/pulls/{number}` returns one pull request.
- `GET /api/v1/repos/{owner}/{repo}/commits/{sha}/status` returns a commit's
  [checks](actions.md#checks).
