import { useState, type MouseEvent, type SubmitEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PasskeyFillIcon } from "@primer/octicons-react";
import {
  addPasskey,
  beginPasskey,
  challengePasskey,
  getListPasskeysQueryKey,
  removePasskey,
  useListPasskeys,
} from "@/api/generated/lyra";
import { Field } from "@/components/forms/Field";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormError } from "@/components/forms/FormError";
import { ErrorNotice } from "@/components/controls/ErrorNotice";
import { DateTime } from "@/components/metadata/DateTime";
import { formValue } from "@/utils/forms";
import { signWithPasskey } from "@/utils/passkeys";

const supported = "PublicKeyCredential" in window;

export function PasskeySettings() {
  const queryClient = useQueryClient();
  const passkeys = useListPasskeys();
  const [version, setVersion] = useState(0);
  const [creation, setCreation] = useState<unknown>(null);
  const confirming = !!passkeys.data?.length && !creation;
  const refresh = () => queryClient.invalidateQueries({ queryKey: getListPasskeysQueryKey() });

  const adding = useMutation({
    mutationFn: async (name: string) => {
      if (confirming) {
        const { public_key } = await challengePasskey({});
        const credential = await signWithPasskey(public_key);
        setCreation((await beginPasskey({ credential })).public_key);
        return false;
      }
      const options = creation ?? (await beginPasskey({})).public_key;
      setCreation(null);
      const created = await navigator.credentials.create({
        publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(
          options as PublicKeyCredentialCreationOptionsJSON,
        ),
      });
      await addPasskey({ name, credential: (created as PublicKeyCredential).toJSON() });
      return true;
    },
    onSuccess: async (added) => {
      if (added) {
        document.querySelector<HTMLDialogElement>("#passkey-editor")?.close();
        await refresh();
      }
    },
  });
  const removing = useMutation({
    mutationFn: async (id: number) => {
      const { public_key } = await challengePasskey({ remove: id });
      return removePasskey(id, { credential: await signWithPasskey(public_key) });
    },
    onSettled: refresh,
  });

  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    adding.mutate(formValue(new FormData(event.currentTarget), "name"));
  }

  function open() {
    setVersion(version + 1);
    setCreation(null);
    adding.reset();
  }

  function remove(event: MouseEvent<HTMLButtonElement>) {
    removing.mutate(Number(event.currentTarget.dataset.id));
  }

  if (passkeys.error) {
    return <ErrorNotice error={passkeys.error} retry={() => void passkeys.refetch()} />;
  }
  return (
    <>
      <div className="lyra-workspace-heading">
        <div>
          <h1 className="lyra-workspace-title">Passkeys</h1>
          <p className="lyra-workspace-meta">
            Starting a task on a machine needs one, with your face, fingerprint or device PIN.
          </p>
        </div>
        {supported && passkeys.data && (
          <button
            className="lyra-workspace-primary"
            type="button"
            commandfor="passkey-editor"
            command="show-modal"
            onClick={open}
          >
            Add a passkey
          </button>
        )}
      </div>
      {!supported && <p className="lyra-workspace-meta">This browser can't use passkeys here.</p>}
      <FormError error={removing.error} />
      <section className="lyra-workspace-panel">
        {passkeys.data?.map((passkey) => (
          <article className="lyra-workspace-row" key={passkey.id}>
            <PasskeyFillIcon size={16} />
            <div className="lyra-workspace-grow">
              <strong>{passkey.name}</strong>
              <p className="lyra-workspace-meta">
                Added <DateTime value={passkey.created_at} />
                {passkey.used_at && (
                  <>
                    {" "}
                    · Last used <DateTime value={passkey.used_at} />
                  </>
                )}
              </p>
            </div>
            <button
              className="lyra-controls-button"
              type="button"
              data-id={passkey.id}
              disabled={removing.isPending}
              onClick={remove}
              aria-label={`Remove ${passkey.name}`}
            >
              Remove
            </button>
          </article>
        ))}
        {passkeys.isPending && <output className="lyra-workspace-empty">Loading passkeys…</output>}
        {passkeys.data?.length === 0 && <p className="lyra-workspace-empty">No passkeys yet.</p>}
      </section>
      <FormDialog
        id="passkey-editor"
        title="Add a passkey"
        onSubmit={save}
        pending={adding.isPending}
        error={adding.error}
        submitLabel={confirming ? "Confirm with a passkey" : "Create passkey"}
        formKey={String(version)}
        description={
          !!passkeys.data?.length && (
            <p className="lyra-workspace-meta">
              {confirming
                ? "Confirm with a passkey you already have, then create the new one."
                : "Confirmed. Now create the new passkey."}
            </p>
          )
        }
      >
        <Field label="Name">
          <input name="name" required placeholder="iPhone" />
        </Field>
      </FormDialog>
    </>
  );
}
