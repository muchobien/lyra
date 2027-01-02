# Web UI

The web interface targets current stable Chrome. It follows your system's light/dark
appearance initially; the header's appearance control saves your selection for this
browser. Dialogs, select menus and popovers use the browser's native controls.

Lyra can be installed as an app, with its own icon and window: from the address bar in Chrome,
or with Add to Home Screen on an iPhone. It still needs a connection to the server.

## Navigation

`/` lists owners and repositories. The header switches repositories and opens Code,
Pull requests, Issues, Actions, Activity and repository settings. On narrow screens,
navigation scrolls horizontally and keeps the selected section visible.

Code contains files, commit history, branches and tags. Branches shows each branch's last
commit and how many commits it is behind and ahead of the default branch; writers can delete
branches other than the default one that no rule protects from deletion.
`/<owner>/<repo>/compare/<base>...<head>` lists the commits on head that aren't on base and
the changes on head since the two share history; Branches links each branch's comparison with
the default branch. Directories open at
`/<owner>/<repo>/tree/<ref>/<path>` and files at `/<owner>/<repo>/blob/<ref>/<path>`; the
ref is the longest branch or tag name the path starts with, or else a commit. Add `?raw`
to a file URL to download it. A file's Blame link, `/<owner>/<repo>/blame/<ref>/<path>`, shows
the commit that last changed each line. Markdown files open rendered; Code, or `?plain=1`, shows
their highlighted source. Press `T` to open the file finder. The repository sidebar shows the latest
stable release and containers associated with its tag, or the latest container when
there is no match. Releases and containers have their own list and detail views.

## Collaboration

Issues and pull requests support creation, edits, comments, labels and assignees. Lists
filter by state, label, assignee and title or issue number. Pull requests include commits,
checks, structured diffs, line comments, reviews and merging. A stacked pull request shows
its position in its [stack](pull-requests.md#stacks) under the title, and the stack top
first, above the trunk, where it can merge it up to itself; the list marks which
pull request each one is stacked on.

A pull request with [artifacts](artifacts.md) has an Artifacts tab that shows each page in a
frame, with a version picker and an Outdated mark when the version shown was made for another
commit than the head. `/artifacts`, in the account menu, lists every artifact; an artifact's own
page also pins, edits and deletes it, and deletes single versions. An artifact with a
[database](artifacts.md#database) has a Data tab there, which lists its documents, deletes them
and exports them as JSON.

An artifact's own page has its [comments](artifacts.md#comments) under the frame, and a form to comment on
the version shown. When a chat published the latest version, a second button
[sends the comment](artifacts.md#sending-a-comment-to-its-chat) to it, and each sent comment says whether it arrived.
New versions, comments and replies appear without reloading.

Go renders Markdown without raw HTML, highlights source with Chroma and parses diffs.
Diffs offer unified and split layouts; narrow screens use unified layout. Large diffs
are expanded on demand. Binary files have a separate state.

Review, line-comment and merge submissions identify the head that was displayed. Go
validates the head and enforces signatures, approvals, checks and allowed merge methods.
Authors can comment on their work; approving it requires a different author identity.

Comment drafts and viewed-file progress survive navigation inside the application and
reset on reload. Drafts are held in memory, not browser storage.

## Delivery and configuration

Actions discovers workflows at a branch or tag. Workflows with declared manual triggers
provide typed inputs. Runs show jobs, steps and incremental logs, with log filtering,
download, pause/follow, cancellation and reruns. Waiting jobs show their runner labels
or dependencies.

Releases support drafts, publishing, generated notes, asset upload/download, replacement,
deletion and checksums. Matching container tags link releases and container images.
Deleting a release can also remove its Git tag; its container images remain.

Activity refreshes from the repository event stream. Its connection indicator shows when
the stream is reconnecting.

Repository readers can view variables, labels and branch rules. Writers can edit variables
and labels. Repository administrators manage secrets and branch rules; unrestricted
administrators also manage instance tokens, signing keys and runners.

Secret values cannot be read back and are cleared from their editor after saving or
closing. New credentials appear once in a masked field with a copy control and are
cleared when their dialog closes.
