import { useState, type MouseEvent, type SubmitEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellIcon } from "@primer/octicons-react";
import {
  deletePushDevice,
  getListPushDevicesQueryKey,
  getPushKey,
  savePushDevice,
  testPushDevice,
  useListPushDevices,
} from "@/api/generated/lyra";
import { Field } from "@/components/forms/Field";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormError } from "@/components/forms/FormError";
import { ErrorNotice } from "@/components/controls/ErrorNotice";
import { DateTime } from "@/components/metadata/DateTime";
import { formValue } from "@/utils/forms";

const supported = "serviceWorker" in navigator && "PushManager" in window;

const eventNames = {
  assigned: "New tasks",
  stale: "Tasks that can't start, or stop before they're closed",
  finished: "Tasks an agent closes",
};

type EventName = keyof typeof eventNames;

const currentSubscription = async () => {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager.getSubscription()) ?? null;
};

async function subscribe(permission: Promise<NotificationPermission>, known: boolean) {
  if ((await permission) !== "granted") {
    throw new Error("Notifications are blocked. Allow them for Lyra in this device's settings.");
  }
  const { public_key } = await getPushKey();
  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  if (!known) {
    await (await registration.pushManager.getSubscription())?.unsubscribe();
  }
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: public_key,
  });
}

export function NotificationSettings() {
  const queryClient = useQueryClient();
  const devices = useListPushDevices();
  const subscription = useQuery({
    queryKey: ["push-subscription"],
    queryFn: async () => (await currentSubscription())?.endpoint ?? null,
    enabled: supported,
  });
  const [version, setVersion] = useState(0);
  const current = devices.data?.find((device) => device.endpoint === subscription.data);
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: getListPushDevicesQueryKey() }),
      queryClient.invalidateQueries({ queryKey: ["push-subscription"] }),
    ]);

  const saving = useMutation({
    gcTime: 0,
    mutationFn: async ({
      form,
      permission,
    }: {
      form: FormData;
      permission: Promise<NotificationPermission>;
    }) => {
      const { endpoint, keys } = (await subscribe(permission, !!current)).toJSON();
      return savePushDevice({
        name: formValue(form, "name"),
        endpoint: endpoint ?? "",
        p256dh: keys?.p256dh ?? "",
        auth: keys?.auth ?? "",
        repos: formValue(form, "repos")
          .split(/[\n,]/)
          .map((repo) => repo.trim())
          .filter(Boolean),
        events: form.getAll("event") as EventName[],
      });
    },
    onSuccess: async () => {
      document.querySelector<HTMLDialogElement>("#device-editor")?.close();
      await refresh();
    },
  });
  const testing = useMutation({
    mutationFn: (id: number) => testPushDevice(id),
    onSettled: refresh,
  });
  const removing = useMutation({
    mutationFn: async (id: number) => {
      await deletePushDevice(id);
      if (id === current?.id) {
        await (await currentSubscription())?.unsubscribe();
      }
    },
    onSettled: refresh,
  });

  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    saving.mutate({
      form: new FormData(event.currentTarget),
      permission: Notification.requestPermission(),
    });
  }

  function edit() {
    setVersion(version + 1);
    saving.reset();
  }

  function test(event: MouseEvent<HTMLButtonElement>) {
    testing.mutate(Number(event.currentTarget.dataset.id));
  }

  function remove(event: MouseEvent<HTMLButtonElement>) {
    removing.mutate(Number(event.currentTarget.dataset.id));
  }

  if (devices.error) {
    return <ErrorNotice error={devices.error} retry={() => void devices.refetch()} />;
  }
  return (
    <>
      <div className="lyra-workspace-heading">
        <div>
          <h1 className="lyra-workspace-title">Notifications</h1>
          <p className="lyra-workspace-meta">
            Each device chooses the repositories and events it's notified about.
          </p>
        </div>
        {supported && (
          <button
            className="lyra-workspace-primary"
            type="button"
            commandfor="device-editor"
            command="show-modal"
            onClick={edit}
          >
            {current ? "Edit this device" : "Turn on for this device"}
          </button>
        )}
      </div>
      {!supported && (
        <p className="lyra-workspace-meta">
          This browser can't receive notifications here. On an iPhone, add Lyra to the Home Screen
          and open it from there.
        </p>
      )}
      <FormError error={testing.error || removing.error} />
      <section className="lyra-workspace-panel">
        {devices.data?.map((device) => (
          <article className="lyra-workspace-row" key={device.id}>
            <BellIcon size={16} />
            <div className="lyra-workspace-grow">
              <strong>{device.name}</strong>
              {device.id === current?.id && (
                <span className="lyra-workspace-meta"> · This device</span>
              )}
              <p className="lyra-workspace-meta">{device.repos.join(", ")}</p>
              <p className="lyra-workspace-meta">
                {device.events.map((name) => eventNames[name as EventName]).join(" · ")}
              </p>
              <p className="lyra-workspace-meta">
                {device.sent_at ? (
                  <>
                    Last sent <DateTime value={device.sent_at} />
                  </>
                ) : (
                  "Nothing sent yet"
                )}
              </p>
              {device.error && <p className="lyra-workspace-meta">{device.error}</p>}
            </div>
            <button
              className="lyra-controls-button"
              type="button"
              data-id={device.id}
              disabled={testing.isPending}
              onClick={test}
              aria-label={`Send a test to ${device.name}`}
            >
              Test
            </button>
            <button
              className="lyra-controls-button"
              type="button"
              data-id={device.id}
              disabled={removing.isPending}
              onClick={remove}
              aria-label={`Remove ${device.name}`}
            >
              Remove
            </button>
          </article>
        ))}
        {devices.isPending && <output className="lyra-workspace-empty">Loading devices…</output>}
        {devices.data?.length === 0 && (
          <p className="lyra-workspace-empty">No device gets notifications.</p>
        )}
      </section>
      <FormDialog
        id="device-editor"
        title="Notifications on this device"
        onSubmit={save}
        pending={saving.isPending}
        error={saving.error}
        submitLabel={current ? "Save" : "Turn on"}
        formKey={String(version)}
      >
        <Field label="Device name">
          <input name="name" required defaultValue={current?.name} placeholder="iPhone" />
        </Field>
        <Field label="Repositories, separated by commas">
          <input
            name="repos"
            required
            autoCapitalize="none"
            defaultValue={current?.repos.join(", ")}
            placeholder="owner/repo, owner/*"
          />
        </Field>
        {Object.entries(eventNames).map(([name, label]) => (
          <label className="lyra-workspace-checkbox" key={name}>
            <input
              type="checkbox"
              name="event"
              value={name}
              defaultChecked={current ? current.events.includes(name) : name !== "finished"}
            />
            {label}
          </label>
        ))}
      </FormDialog>
    </>
  );
}
