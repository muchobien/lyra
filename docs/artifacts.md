# Artifacts

An artifact is an HTML page, or a small static site, published to Lyra with a history of
versions. It can belong to a pull request, to a repository, or to neither. The files that
Actions jobs upload are separate: see [Actions](actions.md#artifacts).

```sh
lyra artifact publish report.html --title "Load test"      # outside any repository
lyra artifact publish ./screens --pr 12 --name screens     # on a pull request
lyra artifact publish report.html --id art0123456789ab     # a new version
```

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

The artifacts listener serves pages and nothing else: it has no API or Git, ignores
credentials and the tailnet login header, and runs on origins other than Lyra's, so a page's
JavaScript can't act as the person viewing it. **Anyone who can reach that listener and knows
an artifact's address can read it**, whatever repository it belongs to. Limit who reaches it
in the proxy in front.

In the API, an artifact of a repository follows that repository's permissions. One outside any
repository needs an unrestricted token.

## Versions

Publishing a name again on the same pull request adds a version. Each version records who
published it and, on a pull request, the head commit it was made for; `--commit` names
another one. The last version left can't be deleted; delete the artifact instead. Deleting a
repository deletes its artifacts.

An upload holds at most 100 MiB in 20,000 files. Each distinct file is stored once in
[storage](operations.md#storage), however many versions contain it, and removed when none does.

Publishing, editing and deleting record `artifact.published`, `artifact.edited` and
`artifact.deleted` in the [event log](events.md).
