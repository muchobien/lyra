import { useState, type SubmitEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LinkExternalIcon, SyncIcon } from "@primer/octicons-react";
import { APIError, type Promotion } from "@/api";
import {
  useGetUpstream,
  useListPromotions,
  setUpstream,
  syncUpstream,
  retryPromotion,
} from "@/api/generated/lyra";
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
  const promotions = useListPromotions(owner, repo);
  const [version, setVersion] = useState(0);
  const missing = upstream.error instanceof APIError && upstream.error.status === 404;
  const refresh = () => queryClient.invalidateQueries(repositoryQueries(owner, repo));

  const syncing = useMutation({
    mutationFn: () => syncUpstream(owner, repo, {}),
    onSuccess: refresh,
  });
  const saving = useMutation({
    gcTime: 0,
    mutationFn: (form: FormData) => {
      const tracked = formValue(form, "tracked")
        .split(/[\s,]+/)
        .filter(Boolean);
      const token = formValue(form, "token");
      return setUpstream(owner, repo, {
        url: formValue(form, "url"),
        tracked,
        sync_interval: Number(formValue(form, "interval") || 0),
        ...(token ? { token } : {}),
      });
    },
    onSuccess: async () => {
      document.querySelector<HTMLDialogElement>("#upstream-editor")?.close();
      await refresh();
    },
  });
  const retrying = useMutation({
    mutationFn: (id: number) => retryPromotion(owner, repo, id),
    onSuccess: refresh,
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
            Sync moves the default branch and tracked branches to GitHub’s commits. Work reaches
            GitHub only as promoted pull requests.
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
      <FormError error={syncing.error || retrying.error} />
      <div className="lyra-workspace-panel">
        {upstream.isPending && <output className="lyra-workspace-empty">Loading upstream…</output>}
        {missing && <p className="lyra-workspace-empty">This repository has no upstream.</p>}
        {current && (
          <>
            <article className="lyra-workspace-row">
              <div className="lyra-workspace-grow">
                <strong>
                  <a href={current.url.replace(/\.git$/, "")}>
                    {current.url.replace(/\.git$/, "")}
                  </a>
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
            <article className="lyra-workspace-row">
              <div className="lyra-workspace-grow">
                <strong>Promoted commits</strong>
                {current.signer.login ? (
                  <>
                    <p className="lyra-workspace-meta">
                      Committed and signed as {current.signer.name} (
                      <code>{current.signer.login}</code>) with <code>{current.signer.email}</code>
                    </p>
                    {current.signer.github_key_id === 0 && (
                      <>
                        <p className="lyra-workspace-meta">
                          The token can’t add signing keys, so GitHub shows these commits as
                          unverified. Add this key as a signing key on{" "}
                          <a href="https://github.com/settings/ssh/new">GitHub</a>:
                        </p>
                        <pre className="lyra-workspace-meta">
                          <code>{current.signer.public_key}</code>
                        </pre>
                      </>
                    )}
                  </>
                ) : (
                  <p className="lyra-workspace-meta">
                    Committed and signed by Lyra: the token can’t read its GitHub user.
                  </p>
                )}
              </div>
              {current.signer.github_key_id > 0 && (
                <span className="lyra-workspace-label">Verified on GitHub</span>
              )}
            </article>
            {current.branches.map((branch) => (
              <article className="lyra-workspace-row" key={branch.branch}>
                <div className="lyra-workspace-grow">
                  <strong>
                    <code>{branch.branch}</code>
                  </strong>
                  <p className="lyra-workspace-meta">
                    Lyra <code>{branch.local.slice(0, 7) || "missing"}</code> · GitHub{" "}
                    <code>{branch.upstream.slice(0, 7) || "missing"}</code>
                  </p>
                </div>
                {branch.ahead > 0 && (
                  <span className="lyra-workspace-label">{branch.ahead} ahead (diverged)</span>
                )}
                {branch.behind > 0 && (
                  <span className="lyra-workspace-count">{branch.behind} behind</span>
                )}
              </article>
            ))}
          </>
        )}
      </div>
      {current && (
        <>
          <h2 className="lyra-workspace-title">Promotions</h2>
          <div className="lyra-workspace-panel">
            {promotions.data?.map((promotion) => (
              <PromotionRow
                key={promotion.id}
                promotion={promotion}
                canRetry={admin}
                retry={() => retrying.mutate(promotion.id)}
              />
            ))}
            {promotions.data?.length === 0 && (
              <p className="lyra-workspace-empty">Nothing has been promoted yet.</p>
            )}
          </div>
        </>
      )}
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
          <Field label="GitHub repository">
            <input
              name="url"
              type="url"
              required
              defaultValue={current?.url.replace(/\.git$/, "")}
              placeholder="https://github.com/acme/api"
            />
          </Field>
          <Field label={current ? "Token (leave empty to keep the current one)" : "Token"}>
            <input name="token" type="password" required={!current} autoComplete="off" />
          </Field>
          <Field label="Tracked branches besides the default branch">
            <input
              name="tracked"
              defaultValue={current?.tracked.join(", ")}
              placeholder="release"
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

function PromotionRow({
  promotion,
  canRetry,
  retry,
}: {
  promotion: Promotion;
  canRetry: boolean;
  retry: () => void;
}) {
  const failed =
    promotion.status === "failed" || (promotion.status === "pushed" && !!promotion.error);
  return (
    <article className="lyra-workspace-row">
      <div className="lyra-workspace-grow">
        <strong>
          {promotion.pull ? `#${promotion.pull} ` : ""}
          {promotion.title}
        </strong>
        <p className="lyra-workspace-meta">
          <code>{promotion.source}</code> → <code>{promotion.target}</code> into{" "}
          <code>{promotion.base}</code> · {promotion.mode} ·{" "}
          <DateTime value={promotion.updated_at} />
        </p>
        {promotion.error && <p className="lyra-workspace-meta">{promotion.error}</p>}
      </div>
      <span className="lyra-workspace-label">{promotion.status}</span>
      {promotion.github_url && (
        <a className="lyra-controls-button" href={promotion.github_url}>
          <LinkExternalIcon size={16} />
          GitHub #{promotion.github_pull}
        </a>
      )}
      {failed && canRetry && (
        <button className="lyra-controls-button" type="button" onClick={retry}>
          Retry
        </button>
      )}
    </article>
  );
}
