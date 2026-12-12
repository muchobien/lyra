import { type CSSProperties, type SubmitEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { StackIcon } from "@primer/octicons-react";
import { type StackPull } from "@/api";
import { useMergePullStack } from "@/api/generated/lyra";
import { repositoryQueries } from "@/api/repositoryQueries";
import { FormDialog } from "@/components/forms/FormDialog";
import { Status } from "@/components/status/Status";
import "@/styles/controls.css";
import "@/styles/workspace.css";
import "./styles.css";

type StackPanelProps = {
  owner: string;
  repo: string;
  number: number;
  stack: StackPull[];
  canWrite: boolean;
};

export function StackPanel({ owner, repo, number, stack, canWrite }: StackPanelProps) {
  const queryClient = useQueryClient();
  const merging = useMergePullStack({
    mutation: {
      onSuccess: async () => {
        document.querySelector<HTMLDialogElement>("#merge-stack")?.close();
        await queryClient.invalidateQueries(repositoryQueries(owner, repo));
      },
    },
  });
  if (stack.length === 0) {
    return null;
  }
  const byHead = new Map(stack.map((entry) => [entry.head, entry]));
  const depths = new Map<number, number>();
  for (const entry of stack) {
    const parent = byHead.get(entry.base);
    depths.set(entry.number, parent ? (depths.get(parent.number) || 0) + 1 : 0);
  }
  const path: StackPull[] = [];
  let current = stack.find((entry) => entry.number === number);
  while (current && !path.includes(current)) {
    path.unshift(current);
    current = byHead.get(current.base);
  }
  const trunk = stack[0].base;

  function open() {
    merging.reset();
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    merging.mutate({
      owner,
      repo,
      number,
      data: { head_sha: path.at(-1)?.head_sha, delete_branch: data.get("delete_branch") === "on" },
    });
  }

  return (
    <section className="lyra-workspace-panel" aria-label="Stack">
      <div className="lyra-workspace-panelHeading">
        <div>
          <strong>
            <StackIcon size={16} /> Stack
          </strong>
          <p className="lyra-workspace-meta">
            {stack.length} open pull requests into <code>{trunk}</code>
          </p>
        </div>
        {canWrite && path.length > 1 && (
          <button
            className="lyra-controls-button"
            type="button"
            commandfor="merge-stack"
            command="show-modal"
            onClick={open}
          >
            Merge stack to #{number}
          </button>
        )}
      </div>
      <ol className="lyra-stack-panel-list">
        {stack.map((entry) => (
          <li
            className="lyra-stack-panel-entry"
            key={entry.number}
            aria-current={entry.number === number ? "true" : undefined}
            style={{ "--depth": depths.get(entry.number) } as CSSProperties}
          >
            <Link
              className="lyra-workspace-link"
              to="/$owner/$repo/pulls/$number"
              params={{ owner, repo, number: entry.number }}
              search={{}}
            >
              #{entry.number} {entry.title}
            </Link>
            <code>{entry.head}</code>
            {entry.checks !== "none" && <Status value={entry.checks}>Checks {entry.checks}</Status>}
            {entry.conflicts.length > 0 && (
              <span className="lyra-workspace-meta">Conflicts in {entry.conflicts.join(", ")}</span>
            )}
            {entry.conflicts.length === 0 && entry.blocked.length > 0 && (
              <span className="lyra-workspace-meta">{entry.blocked[0]}</span>
            )}
          </li>
        ))}
      </ol>
      {canWrite && path.length > 1 && (
        <FormDialog
          id="merge-stack"
          title={<>Merge stack into {trunk}</>}
          onSubmit={submit}
          pending={merging.isPending}
          error={merging.error}
          submitLabel={merging.isPending ? "Merging…" : "Squash and merge each"}
          description={
            <p className="lyra-workspace-meta">
              Each pull request becomes its own squash commit on <code>{trunk}</code>, bottom first.
              If any of them can't be merged, none are.
            </p>
          }
        >
          <ol>
            {path.map((entry) => (
              <li key={entry.number}>
                #{entry.number} {entry.title} <code>{entry.head_sha.slice(0, 7)}</code>
              </li>
            ))}
          </ol>
          <label className="lyra-workspace-checkbox">
            <input type="checkbox" name="delete_branch" />
            Delete the merged branches
          </label>
        </FormDialog>
      )}
    </section>
  );
}
