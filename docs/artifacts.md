# Artifacts

An artifact is an HTML page, or a small static site, published to Lyra with a history of
versions. It can belong to a pull request, to a repository, or to neither. The files that
Actions jobs upload are separate: see [Actions](actions.md#artifacts).

```sh
lyra artifact publish report.html --title "Load test"      # outside any repository
lyra artifact publish ./screens --pr 12 --name screens     # on a pull request
lyra artifact publish report.html --id art0123456789ab     # a new version
```

## Templates

`--template` builds the page, so publishing needs no HTML:

```sh
lyra artifact publish ./screens --pr 12 --template compare   # before/after screenshots
lyra artifact publish findings.json --template report        # text and figures only
```

| Template | Builds |
| --- | --- |
| `compare` | Before and after screenshots with a slider, side by side and difference view |
| `gallery` | A grid of images, grouped by folder |
| `report` | A summary, key figures and sections of text, tables and images |
| `options` | Options for a decision, with pros, cons and a recommendation |
| `walkthrough` | Steps in order, with who does each one |
| `checklist` | Items to tick, [kept in its database](#templates-that-save) |

The directory holds the images and other files the page uses and a `data.json` with its text.
`compare` and `gallery` work without one. `lyra artifact templates` prints each template's JSON
Schema, and publishing is refused when `data.json` doesn't fit it or names a missing image.

`compare` pairs images whose paths differ only in the word `before` or `after`, or `develop` or
`pr`: `home-before.png` with `home-after.png`, or `before/home.png` with `after/home.png`.

The rendered page and the template's files are part of the version, so changing a template
doesn't change what's published.

### Templates that save

`options` and `checklist` use the artifact's [database](#database), so publish them with `--database`:

```sh
lyra artifact publish layout.json --template options --database
lyra artifact data get <artifact> choice current            # {"option":"Grid","note":"Smaller gaps"}

lyra artifact publish release.json --template checklist --database
lyra artifact data list <artifact> items                    # ticked and added items
lyra artifact data set <artifact> items dns --body '{"title":"Check the DNS"}'
```

- `options` lets the reader pick one and leave a note, in the document `choice/current`. `option` is
  the option's name, or null for "None of these". Without a database the page only shows the options.
- `checklist` keeps one document per item in `items`, where `done` is the tick. An item of `data.json`
  has no document until it's ticked, and keeps its tick in later versions while its `id` is the same.
  A document with another id and a `title` is an added item; the page adds them too. To tick one with
  `lyra artifact data set`, pass `--merge` so that it keeps its title.

### Your own templates

A repository adds templates in `.lyra/templates/<name>/`, and `lyra` finds them when it runs
inside that repository. One with the name of a built-in template replaces it. The directory holds:

- `index.html`: the page, a Go [`html/template`](https://pkg.go.dev/html/template).
- `schema.json`: optional, the JSON Schema of `data.json`. Its `description` is the template's.
- Any other file is published with the page.

The page can link `style.css`, the built-in templates' style, unless the template has its own. It
gets:

| Value | Holds |
| --- | --- |
| `.Title` | The artifact's title |
| `.Data` | The contents of `data.json` |
| `.Images` | The directory's images: `.Path`, `.Name`, `.Group` (its folder), `.Width`, `.Height` |
| `.Pairs` | Images paired as `compare` does: `.Name`, `.Before`, `.After`, `.Same` |
| `.Changed` | How many pairs aren't the same |
| `markdown` | A function that renders Markdown, without raw HTML |
| `file` | A function that returns a path, or fails when the directory doesn't have it |
| `fail` | A function that stops publishing with a message |

## Turning it on

Artifacts need their own listener and a wildcard domain:

```sh
lyra serve --artifacts-listen :8081 --artifacts-url https://artifacts.example.com
```

Point `artifacts.example.com` and `*.artifacts.example.com` at the second listener. Without these flags publishing is
refused, and the rest of Lyra works as before.

## Addresses

Every artifact and every version is its own origin:

- `https://<artifact-id>.artifacts.example.com/` serves the latest version, revalidated on
  each visit.
- `https://<version-id>.artifacts.example.com/` always serves that version, and browsers can
  keep it.

`https://artifacts.example.com/a/<artifact-id>` redirects to the artifact.

A directory serves its `index.html`, a path without an extension tries `<path>.html`, and a
missing path serves `404.html` when the artifact has one.

## Access

The artifacts listener serves pages and [their databases](#in-a-page): it has none of Lyra's
API or Git, ignores credentials and the tailnet login header, and runs on origins other than
Lyra's, so a page's JavaScript can't act as the person viewing it. **Anyone who can reach that
listener and knows an artifact's address can read it, and write its database if it has one**,
whatever repository it belongs to. Limit who reaches it in the proxy in front.

In the API, an artifact of a repository follows that repository's permissions. One outside any
repository needs an unrestricted token.

## Versions

Publishing a name again on the same pull request adds a version. Each version records who
published it and, on a pull request, the head commit it was made for; `--commit` names
another one. The last version left can't be deleted; delete the artifact instead. Deleting a
repository deletes its artifacts.

An upload holds at most 100 MiB in 20,000 files. Each distinct file is stored once in
[storage](operations.md#storage), however many versions contain it, and removed when none does.

## Comments

An artifact's page in Lyra, the `lyra_url` in what `lyra artifact publish` and `view` print, takes comments
about the version it shows. So does the command:

```sh
lyra artifact comment <artifact> --body "The totals on the second chart are wrong"
lyra artifact comments <artifact>
```

They follow the artifact's permissions: reading needs `read` and commenting needs `write`. The published
page doesn't show them and can't add any. A comment holds at most 10,000 characters of Markdown.

Deleting a version keeps its comments, and deleting the artifact deletes them. When a deleted version's
number is used again, `version_id` tells which of the two a comment is about.

### Sending a comment to its chat

Each version records the machine and chat that published it. A comment can be sent to the chat that
published the latest version, also when it's about an older one:

- **Signing:** sending needs the signature of a [passkey](authentication.md#passkeys) for
  that artifact, chat and text, good once and within 5 minutes. A new comment is saved and sent together, so a
  refused signature saves nothing.
- **What can be sent:** a new comment, or an earlier one by the same login, as often as needed. Comments by
  agents can't be sent.
- **When it's refused (HTTP 409):** the latest version has no recorded chat or machine, another chat published
  since the page was read, or another comment on the artifact is still waiting.
- **Delivery:** `lyra machine watch` on the chat's machine takes it once and sends it, also when the chat had
  finished. One that isn't taken within 10 minutes expires. When the chat can't continue, the comment stays with
  the reason, and no other chat starts.
- **What the agent may do:** publish a new version of that artifact and reply with a comment. The message tells it
  to ask the user in the chat about anything else.
- **Notifications:** the devices of the login are [told](notifications.md#what-is-sent) when the comment can't be
  delivered, and when that chat publishes a version or replies.

The comment's `message` says where it went and its state: `waiting`, `sent`, `failed` with the `reason`, or
`expired`. Only the last time it was sent is kept.

## Database

An artifact published with `--database` keeps documents: JSON objects, each in a collection.

```sh
lyra artifact publish plan.html --database
lyra artifact data set <artifact> tasks dns --body '{"title":"Move the DNS","done":false}'
lyra artifact data set <artifact> tasks dns --merge --body '{"done":true}'
lyra artifact data list <artifact> tasks
```

The documents belong to the artifact, not to a version: publishing a new one keeps them, and
deleting the artifact deletes them. They follow the artifact's permissions in the API.

Each write gives the document a new revision and records who made it. A write that names the
revision it read is refused (HTTP 409) when the document changed since. Writes aren't in the
event log.

A document holds at most 256 KiB of JSON, and a database 5,000 documents and 20 MiB.
`lyra artifact edit <artifact> --database=false` turns the database off and keeps its documents,
which are back when it's turned on again.

### In a page

Every artifact's address serves the SDK, which adds `lyra.db` to the page:

```html
<script src="/_/sdk.js"></script>
<script>
  const tasks = lyra.db.collection("tasks");
  tasks.where("done", "==", false).orderBy("title").onSnapshot(({ docs }) => {
    list.replaceChildren(...docs.map((task) => new Option(task.get("title"), task.id)));
  });
  list.onchange = () => tasks.doc(list.value).update({ done: true });
</script>
```

| Call | Does |
| --- | --- |
| `collection(name)` | A collection; also a query for all its documents, by id |
| `.where(field, operator, value)` | Keeps documents that have the field and match: `==`, `!=`, `<`, `<=`, `>`, `>=`, `in`, `not-in`, `array-contains` |
| `.orderBy(field, "desc")` | Sorts by a top-level field, ascending without the second argument |
| `.limit(count)` | Keeps the first documents |
| `.get()` | The documents now: `{ docs, size, empty }` |
| `.onSnapshot(next, error)` | Calls `next` with the same now and after each change; returns a function that stops it |
| `.add(data)` | Creates a document with a new id |
| `.doc(id)` | One document, with `get()`, `set(data)`, `update(fields)`, `delete()` and `onSnapshot(next, error)` |

A document read has `id`, `exists`, `revision`, `createdAt`, `updatedAt`, `data()` and
`get(field)`. `update` replaces the top-level fields it names and fails when the document doesn't
exist. `set` and `update` take `{ revision }` as their last argument, to fail when the document
has another one. A failed call rejects with an error whose `status` is the HTTP status, or 0 when
the server can't be reached.

Changes reach `onSnapshot` from every page and from the API. After a lost connection the page
connects again and reads what it missed. `error` is called when the data can't be read, such as
when the artifact has no database. The page keeps trying, and calls `next` once it can read again.

- Queries run in the page, which reads the whole collection.
- A version's own address can read the artifact's data, and its writes are refused (HTTP 403).
- A page can use only its own artifact's database: another origin's writes are refused.
- Writes from a page are recorded as `anonymous`, because the listener doesn't know who is
  looking. Treat them as input from anyone who can open the page, not as an approval.
- Show text from documents with `textContent`, not as HTML.

The paths under `/_/` belong to the SDK, and an upload with files there is refused.

## Importing

`PUT /api/artifacts/{id}/versions/{number}` stores a version made elsewhere with its own IDs
and dates, so its addresses keep working. It needs an unrestricted admin token, creates the
artifact outside any repository, and refuses a version that already exists. The API client is
`importArtifactVersion` in the [OpenAPI document](../api/openapi.yaml).

## Events

Publishing, editing, deleting and commenting record `artifact.published`, `artifact.edited`,
`artifact.deleted` and `artifact.commented`, which includes the text, in the [event log](events.md). Sending a
comment to its chat records `artifact.message_requested`, also with the text, then `artifact.message_sent` and, when
it couldn't be delivered, `artifact.message_failed` with the reason.
