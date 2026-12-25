# GitHub mirrors

A repository can mirror a public GitHub repository, its upstream. It's meant for
[hosting actions](actions.md#hosting-actions), so runners clone `actions/checkout` from Lyra
instead of GitHub:

```sh
lyra repo create actions/checkout --upstream https://github.com/actions/checkout --interval 24h
```

The first sync runs before the command returns, and the repository isn't created when it
fails. An existing repository becomes a mirror with:

```sh
lyra upstream set -R pnpm/setup https://github.com/pnpm/setup --interval 24h
lyra upstream sync -R pnpm/setup
```

## What a sync copies

- **The default branch**, which also becomes Lyra's default branch, and **every tag**. Refs
  that moved on GitHub move in Lyra too, force pushes and moving tags such as `v4` included.
- Other GitHub branches aren't copied. Branches and tags that only Lyra has stay, and so do
  tags deleted on GitHub.
- All refs move together or none does. The first sync from an upstream is refused when the
  branch has commits GitHub doesn't.
- Each sync is recorded as `upstream.synced` with the refs it moved. It queues no Actions runs.

`--interval` syncs automatically, except while Lyra is read-only; without it, `lyra upstream
sync` does it on request. `lyra upstream view` shows the last sync and its error.

## Limits

- A mirror refuses pushes and merges. `lyra upstream delete` turns it into a normal
  repository and keeps its branches and tags.
- Upstreams must live on `--github-url` (default `https://github.com`) and be readable
  without signing in.
- Setting and removing the upstream needs `admin`; syncing needs `write`.
