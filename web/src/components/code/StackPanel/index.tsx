import { type SubmitEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  AlertIcon,
  BlockedIcon,
  GitBranchIcon,
  GitPullRequestIcon,
  StackIcon,
} from "@primer/octicons-react";
import { type StackPull } from "@/api";
import { useMergePullStack } from "@/api/generated/lyra";
import { repositoryQueries } from "@/api/repositoryQueries";
import { FormDialog } from "@/components/forms/FormDialog";
import { RunState } from "@/components/status/RunState";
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
  const position = stack.findIndex((entry) => entry.number === number);
  const path = stack.slice(0, position + 1);
  const trunk = stack[0].base;
  const bottom = path[0];
  const canMerge =
    canWrite && path.length > 1 && bottom.conflicts.length === 0 && bottom.blocked.length === 0;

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
    <section className="lyra-workspace-panel" id="stack" aria-label="Stack">
      <div className="lyra-workspace-panelHeading">
        <div>
          <h2 className="lyra-stack-panel-heading">
            <StackIcon size={16} />
            Stack
          </h2>
          <p className="lyra-workspace-meta">
            {position + 1} of {stack.length} pull requests into <code>{trunk}</code>
          </p>
        </div>
        {canMerge && (
          <button
            className="lyra-controls-button"
            type="button"
            commandfor="merge-stack"
            command="show-modal"
            onClick={open}
          >
            Merge #{bottom.number}–#{number}
          </button>
        )}
      </div>
      <ol className="lyra-stack-panel-list" reversed>
        {stack.toReversed().map((entry) => (
          <li
            className="lyra-stack-panel-entry"
            key={entry.number}
            aria-current={entry.number === number ? "page" : undefined}
          >
            <span className="lyra-stack-panel-node">
              <GitPullRequestIcon size={16} />
            </span>
            <Link
              className="lyra-stack-panel-body"
              to="/$owner/$repo/pulls/$number"
              params={{ owner, repo, number: entry.number }}
              search={{}}
              title={entry.head}
            >
              <span className="lyra-stack-panel-title">{entry.title}</span>
              <span className="lyra-stack-panel-number">#{entry.number}</span>
            </Link>
            <span className="lyra-stack-panel-state">
              {entry.conflicts.length > 0 && (
                <span
                  className="lyra-stack-panel-conflicts"
                  title={`Conflicts in ${entry.conflicts.join(", ")}`}
                >
                  <AlertIcon size={16} />
                  <span className="lyra-controls-srOnly">
                    Conflicts in {entry.conflicts.join(", ")}
                  </span>
                </span>
              )}
              {entry.conflicts.length === 0 && entry.blocked.length > 0 && (
                <span className="lyra-stack-panel-blocked" title={entry.blocked.join("\n")}>
                  <BlockedIcon size={16} />
                  <span className="lyra-controls-srOnly">{entry.blocked.join(". ")}</span>
                </span>
              )}
              {entry.checks !== "none" && <RunState status={entry.checks} />}
            </span>
          </li>
        ))}
        <li className="lyra-stack-panel-entry lyra-stack-panel-trunk">
          <span className="lyra-stack-panel-node">
            <GitBranchIcon size={16} />
          </span>
          <code>{trunk}</code>
        </li>
      </ol>
      {canMerge && (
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
          <ol className="lyra-stack-panel-merge">
            {path.map((entry) => (
              <li key={entry.number}>
                <span className="lyra-stack-panel-title">{entry.title}</span>
                <span className="lyra-stack-panel-meta">
                  #{entry.number} · {entry.head_sha.slice(0, 7)}
                </span>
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
