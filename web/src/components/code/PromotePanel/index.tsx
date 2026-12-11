import { useContext, useState, type ChangeEvent, type SubmitEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LinkExternalIcon, MarkGithubIcon } from "@primer/octicons-react";
import { IdentityContext, type PromoteRequestMode } from "@/api";
import { useGetUpstream, useListPromotions, promote } from "@/api/generated/lyra";
import { repositoryQueries } from "@/api/repositoryQueries";
import { Field } from "@/components/forms/Field";
import { FormDialog } from "@/components/forms/FormDialog";
import "@/styles/controls.css";
import "@/styles/workspace.css";

type PromotePanelProps = { owner: string; repo: string; number: number };

export function PromotePanel({ owner, repo, number }: PromotePanelProps) {
  const identity = useContext(IdentityContext);
  const queryClient = useQueryClient();
  const upstream = useGetUpstream(owner, repo, { query: { retry: false } });
  const promotions = useListPromotions(owner, repo, { query: { enabled: !!upstream.data } });
  const [mode, setMode] = useState<PromoteRequestMode>("rebase");
  const [ready, setReady] = useState(false);
  const preview = useMutation({
    gcTime: 0,
    mutationFn: (next: PromoteRequestMode) =>
      promote(owner, repo, { pull: number, mode: next, dry_run: true }),
  });
  const promoting = useMutation({
    gcTime: 0,
    mutationFn: () =>
      promote(owner, repo, { pull: number, mode, ready, expect: preview.data?.source_sha }),
    onSuccess: async () => {
      document.querySelector<HTMLDialogElement>("#promote-pull")?.close();
      await queryClient.invalidateQueries(repositoryQueries(owner, repo));
    },
  });
  if (!upstream.data) {
    return null;
  }
  const latest = promotions.data?.find((promotion) => promotion.pull === number);
  const admin = identity?.scope === "admin";

  function open() {
    promoting.reset();
    preview.mutate(mode);
  }

  function modeChanged(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.currentTarget.value as PromoteRequestMode;
    setMode(next);
    preview.mutate(next);
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    promoting.mutate();
  }

  return (
    <section className="lyra-workspace-panel" aria-label="GitHub promotion">
      <div className="lyra-workspace-panelHeading">
        <div>
          <strong>
            <MarkGithubIcon size={16} /> GitHub
          </strong>
          <p className="lyra-workspace-meta">
            {latest
              ? `Promoted to ${latest.target} into ${latest.base}: ${latest.status}${latest.error ? ` (${latest.error})` : ""}`
              : `Not promoted to ${upstream.data.url.replace(/\.git$/, "")} yet.`}
          </p>
        </div>
        {latest?.github_url && (
          <a className="lyra-controls-button" href={latest.github_url}>
            <LinkExternalIcon size={16} />
            GitHub #{latest.github_pull}
          </a>
        )}
        {admin && (
          <button
            className="lyra-workspace-primary"
            type="button"
            commandfor="promote-pull"
            command="show-modal"
            onClick={open}
          >
            {latest ? "Promote again" : "Promote to GitHub"}
          </button>
        )}
      </div>
      {admin && (
        <FormDialog
          id="promote-pull"
          title="Promote to GitHub"
          onSubmit={submit}
          pending={promoting.isPending}
          error={promoting.error || preview.error}
          submitLabel={promoting.isPending ? "Promoting…" : "Push and open pull request"}
          submitDisabled={!preview.data || preview.isPending}
          description={
            preview.data && (
              <p className="lyra-workspace-meta">
                Pushes <code>{preview.data.target}</code> and opens a GitHub pull request into{" "}
                <code>{preview.data.base}</code>.
              </p>
            )
          }
        >
          <Field label="Mode">
            <select className="lyra-controls-select" value={mode} onChange={modeChanged}>
              <option value="rebase">Rebase each commit onto GitHub</option>
              <option value="squash">Squash into one commit</option>
              <option value="branch">Push the commits as they are</option>
            </select>
          </Field>
          {preview.isPending && <output className="lyra-workspace-empty">Preparing…</output>}
          {preview.data && (
            <ul>
              {preview.data.commits.map((commit) => (
                <li key={commit.sha}>
                  <code>{commit.sha.slice(0, 7)}</code> {commit.subject}
                  {!commit.promoted && " (already on GitHub, skipped)"}
                </li>
              ))}
            </ul>
          )}
          <label className="lyra-workspace-checkbox">
            <input
              type="checkbox"
              checked={ready}
              onChange={(event) => setReady(event.currentTarget.checked)}
            />
            Ready for review (otherwise a draft)
          </label>
        </FormDialog>
      )}
    </section>
  );
}
