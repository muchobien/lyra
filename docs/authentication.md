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

## Passkeys

A browser and an agent that share a login look the same to Lyra. A passkey tells them apart:
[starting an issue on a machine](pull-requests.md#starting-an-issue-on-a-machine) and sending a
message, a review or [an artifact's comment](artifacts.md#sending-a-comment-to-its-chat) to a chat
need its signature, made with a face, a fingerprint or the device's PIN.

Add them in **Settings**, then **Passkeys**. They belong to the login.

- The first passkey needs only the login, so add it before agents use the server. Every
  [device with notifications](notifications.md) is told when one is added.
- Adding another or removing one needs the signature of a passkey the login already has.
- Each signature is for one action and works once, within 5 minutes.
- Passkeys belong to the server's host name, and browsers require HTTPS, except on
  `localhost`. They stop working if the host name changes.

If every passkey is lost, delete them from the database on the server, then add a new one:

```sh
sqlite3 lyra.db "DELETE FROM passkeys WHERE user = '<login>'"
```

Passkeys don't protect against someone who can write to the server's data directory.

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

The file's `watch` object is only for `lyra machine watch`, which
[starts issues on a machine](pull-requests.md#starting-an-issue-on-a-machine):

| Key | What it sets |
| --- | --- |
| `repo` | Repository whose issues to watch, as `owner/name`; required |
| `checkouts` | Folder that holds the git checkouts, as `<folder>/<name>` inside it; required |
| `autostart` | Checkouts, as `<folder>/<name>`, where issues start without anyone pressing Start; empty by default |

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

A chat app that runs agents has its own id for each conversation, which isn't the agent's
session id. The `Lyra-Chat` header (`LYRA_CHAT` in the CLI) records it, and inside
[Orca](https://www.onorca.dev) the CLI defaults to the Orca session id. It leads from an issue,
pull request or comment to the chat that wrote it:

```sh
orca agent show "$(lyra pr view 12 --jq .author.chat)"
```

While `lyra machine watch` runs on the chat's machine, the web UI shows what the chat is doing and
the last thing its agent said: on an open pull request, the chat that opened it, and on an open
issue, the one that holds its [claim](pull-requests.md#claims). The machine sends that for those
chats only, with secrets left out, and everyone who can read the repository can see it.

The agent and session also decide who "someone else" is when
[waiting for events](events.md). As assignees:

- `@me` is the agent name when one is set, otherwise the login;
- `@owner` is always the login behind the request: the person an agent works for;
- `@machine` is the machine name, and is refused when the request has none.

These names are labels the client sends. They give no permissions.
