# Notifications

Lyra sends web push notifications about issues and artifacts to phones and computers, also while it's
closed there.

## Turning them on

Open **Settings**, then **Notifications**, on the device itself. Each device has a name, the
repositories it follows (`owner/repo` or `owner/*`) and the events it's notified about. The same
page sends a test, shows when a notification was last sent and why the last one failed, and
removes devices.

- **iPhone:** iOS allows notifications only for apps on the Home Screen. Add Lyra there and
  open it from there first.
- **Mac:** install Lyra from Chrome, so notifications carry Lyra's name and icon.
- Browsers require HTTPS, except on `localhost`.

## What is sent

| Event | Notification |
| --- | --- |
| New tasks | An open issue is assigned to someone, on opening or later: "New task for vega". If it's claimed within 3 seconds, "Started on mac" instead |
| Tasks that can't start, or stop | A machine [can't start](pull-requests.md#starting-an-issue-on-a-machine) an issue: "Couldn't start on vega". A [claim](pull-requests.md#claims) expires without the issue being closed: "Task stopped on mac" |
| Tasks an agent closes | "Task finished on vega". Issues closed without an agent name aren't notified |

Every device of a login is also told, whatever it chose:

- when a [passkey](authentication.md#passkeys) is added to the login
- when a [review sent to an agent](pull-requests.md#sending-a-review-to-the-agent) or an
  [artifact's comment](artifacts.md#sending-a-comment-to-its-chat) can't be delivered. One that expires isn't
  notified
- when the chat that got an artifact's comment answers: "New version from vega" or "Reply from vega",
  whichever comes first, and once for each time a comment is sent

A notification has the title of the issue, pull request or artifact and opens it; its text isn't sent. A
newer one about the same issue replaces the older one. Notifications are encrypted for the device, so the
push service sees only when one was sent and to which device.

## Delivery

- Lyra follows its event log and keeps its position, so a restart loses nothing. Events more than
  an hour old are skipped.
- A push service that can't be reached or answers with a temporary error is tried four times in
  about 13 seconds. The push service keeps a notification for up to a day while the device is
  offline.
- A device its push service still doesn't know after those four tries is removed. Turn notifications on there again.
- Read-only mode holds notifications until it's turned off.

## Server settings

The server needs outgoing HTTPS to the push services in `--push-services`
(`LYRA_PUSH_SERVICES`): Apple, Google, Mozilla and Microsoft by default. Devices can register
only with those.

The key that identifies Lyra to the push services is in the database, encrypted with the
[secrets key](operations.md#data-directory). A restored backup keeps its devices when it starts
with the same secrets key; with another one, it can't send notifications.
