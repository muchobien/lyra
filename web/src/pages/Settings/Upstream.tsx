import { useState, type SubmitEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SyncIcon } from "@primer/octicons-react";
import { APIError } from "@/api";
import { useGetUpstream, setUpstream, syncUpstream } from "@/api/generated/lyra";
import { repositoryQueries } from "@/api/repositoryQueries";
import { Field } from "@/components/forms/Field";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormError } from "@/components/forms/FormError";
import { ErrorNotice } from "@/components/controls/ErrorNotice";
import { DateTime } from "@/components/metadata/DateTime";
import { formValue } from "@/utils/forms";

type UpstreamProps = { owner: string; repo: string; admin: boolean; canWrite: boolean };

export function UpstreamSettings({ owner, repo, admin, canWrite }: UpstreamProps) {
  const queryClient = useQueryClient();
  const upstream = useGetUpstream(owner, repo, { query: { retry: false } });
  const [version, setVersion] = useState(0);
  const missing = upstream.error instanceof APIError && upstream.error.status === 404;
  const refresh = () => queryClient.invalidateQueries(repositoryQueries(owner, repo));

  const syncing = useMutation({
    mutationFn: () => syncUpstream(owner, repo),
    onSettled: refresh,
  });
  const saving = useMutation({
    gcTime: 0,
    mutationFn: (form: FormData) =>
      setUpstream(owner, repo, {
        url: formValue(form, "url"),
        sync_interval: Number(formValue(form, "interval") || 0),
      }),
    onSuccess: async () => {
      document.querySelector<HTMLDialogElement>("#upstream-editor")?.close();
      await refresh();
    },
  });

  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    saving.mutate(new FormData(event.currentTarget));
  }

  if (upstream.error && !missing) {
    return <ErrorNotice error={upstream.error} retry={() => void upstream.refetch()} />;
  }
  const current = upstream.data;
  return (
    <>
      <div className="lyra-workspace-heading">
        <div>
          <h1 className="lyra-workspace-title">GitHub upstream</h1>
          <p className="lyra-workspace-meta">
            Sync copies the default branch and tags of a public GitHub repository. A repository with
            an upstream refuses pushes and merges.
          </p>
        </div>
        <div className="lyra-workspace-headingActions">
          {current && canWrite && (
            <button
              className="lyra-controls-button"
              type="button"
              disabled={syncing.isPending}
              onClick={() => syncing.mutate()}
            >
              <SyncIcon size={16} />
              {syncing.isPending ? "Syncing…" : "Sync now"}
            </button>
          )}
          {admin && (
            <button
              className="lyra-workspace-primary"
              type="button"
              commandfor="upstream-editor"
              command="show-modal"
              onClick={() => setVersion(version + 1)}
            >
              {current ? "Edit upstream" : "Set upstream"}
            </button>
          )}
        </div>
      </div>
      <FormError error={syncing.error} />
      <div className="lyra-workspace-panel">
        {upstream.isPending && <output className="lyra-workspace-empty">Loading upstream…</output>}
        {missing && <p className="lyra-workspace-empty">This repository has no upstream.</p>}
        {current && (
          <article className="lyra-workspace-row">
            <div className="lyra-workspace-grow">
              <strong>
                <a href={current.url.replace(/\.git$/, "")}>{current.url.replace(/\.git$/, "")}</a>
              </strong>
              <p className="lyra-workspace-meta">
                {current.synced_at ? (
                  <>
                    Synced <DateTime value={current.synced_at} />
                  </>
                ) : (
                  "Never synced"
                )}
                {current.sync_interval > 0 && <> · every {current.sync_interval} minutes</>}
              </p>
              {current.sync_error && <p className="lyra-workspace-meta">{current.sync_error}</p>}
            </div>
          </article>
        )}
      </div>
      {admin && (
        <FormDialog
          id="upstream-editor"
          title="GitHub upstream"
          onSubmit={save}
          pending={saving.isPending}
          error={saving.error}
          submitLabel={saving.isPending ? "Saving…" : "Save"}
          formKey={String(version)}
        >
          <Field label="Public GitHub repository">
            <input
              name="url"
              type="url"
              required
              defaultValue={current?.url.replace(/\.git$/, "")}
              placeholder="https://github.com/actions/checkout"
            />
          </Field>
          <Field label="Sync every (minutes, 0 for never)">
            <input
              name="interval"
              type="number"
              min={0}
              defaultValue={current?.sync_interval ?? 0}
            />
          </Field>
        </FormDialog>
      )}
    </>
  );
}
