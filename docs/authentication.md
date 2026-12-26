# Authentication

## The tailnet login

Requests from a `--trusted-proxy` address carrying `Tailscale-User-Login` act as that login
with full access, if it is listed in `--allow-login`. The header is ignored from any other
address. This is how you use the web UI, behind a Tailscale proxy.

## Tokens

Agents and scripts use tokens:

- as `Authorization: Bearer <token>` for the API and the CLI (`LYRA_TOKEN`);
- as the password, with any user name, for Git over HTTPS and `docker login`.

A token has:

- a **scope**: `read` < `write` < `admin`;
- an optional **list of repositories**: `owner/repo`, or `owner/*` for all of an owner's
  repositories. A token without a list is *unrestricted*;
- an optional **expiry**.

Only a token's SHA-256 hash is stored. Managing tokens, keys, owners and runners needs an
unrestricted admin token.

```sh
lyra token create --name claude --scope write --repo 'krosf/*' --expires 720h
```

## CLI configuration

The CLI needs the server URL, from `LYRA_URL` or the `url` of
`$XDG_CONFIG_HOME/lyra/config.json` (`~/.config/lyra/config.json`). The token comes from
`LYRA_TOKEN` or the file's `token`, and the [machine name](#agents-sessions-and-machines)
from `LYRA_MACHINE` or the file's `machine`. Environment variables win over the file. A file
with a token must be readable only by its owner (`chmod 600`).

```json
{"url": "https://lyra.example.com", "token": "..."}
```

On the tailnet behind a Tailscale proxy, the URL alone is enough.

## Anonymous clones

Every request needs one of the above, except cloning and fetching repositories of the
owners in `--actions-owners`, which works without credentials so runners can fetch actions
from Lyra. See [hosting actions](actions.md#hosting-actions).

## Agents, sessions and machines

`Lyra-Agent`, `Lyra-Session` and `Lyra-Machine` headers (`LYRA_AGENT`, `LYRA_SESSION` and
`LYRA_MACHINE` in the CLI) are recorded with every write and push, so you can tell agents and
the machines they run on apart. Inside Claude Code or Codex, the CLI defaults the agent to
`claude` or `codex` and the session to that session's id. The machine has no default: name it
once in the CLI's config file.

The agent and session also decide who "someone else" is when
[waiting for events](events.md). As assignees:

- `@me` is the agent name when one is set, otherwise the login;
- `@owner` is always the login behind the request: the person an agent works for;
- `@machine` is the machine name, and is refused when the request has none.

These names are labels the client sends. They give no permissions.
