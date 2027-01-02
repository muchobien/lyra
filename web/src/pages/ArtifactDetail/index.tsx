import { Link } from "@tanstack/react-router";
import {
  BrowserIcon,
  DatabaseIcon,
  PencilIcon,
  PinIcon,
  PinSlashIcon,
  TrashIcon,
} from "@primer/octicons-react";
import { ArtifactPanel } from "@/components/code/ArtifactPanel";
import { CopyButton } from "@/components/controls/CopyButton";
import { ErrorNotice } from "@/components/controls/ErrorNotice";
import { ScrollNavigation } from "@/components/controls/ScrollNavigation";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { Field } from "@/components/forms/Field";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormError } from "@/components/forms/FormError";
import "@/styles/controls.css";
import "@/styles/workspace.css";
import { ArtifactComments } from "./ArtifactComments";
import { ArtifactData } from "./ArtifactData";
import { useConnect, type ArtifactDetailProps } from "./connect";

export function ArtifactDetail({ id }: ArtifactDetailProps) {
  const { artifact, tab, canWrite, editing, removing, retry, togglePinned, submitEdit, remove } =
    useConnect({ id });

  if (artifact.error) {
    return <ErrorNotice error={artifact.error} retry={retry} />;
  }
  if (!artifact.data) {
    return <output className="lyra-workspace-empty">Loading artifact…</output>;
  }

  const { title, description, pinned, database, pull, url } = artifact.data;
  const [owner, repo] = artifact.data.repo.split("/");
  return (
    <>
      <title>{`${title} · Artifacts · Lyra`}</title>

      <div className="lyra-workspace-heading">
        <div className="lyra-workspace-grow">
          <h1 className="lyra-workspace-title">{title}</h1>
          {description && <p className="lyra-workspace-muted">{description}</p>}
          <p className="lyra-workspace-meta">
            <Link className="lyra-workspace-link" to="/artifacts" search={{}}>
              Artifacts
            </Link>
            {repo && " · "}
            {repo && pull !== 0 && (
              <Link
                className="lyra-workspace-link"
                to="/$owner/$repo/pulls/$number"
                params={{ owner, repo, number: pull }}
                search={{ tab: "artifacts" }}
              >
                {owner}/{repo}#{pull}
              </Link>
            )}
            {repo && pull === 0 && (
              <Link
                className="lyra-workspace-link"
                to="/$owner/$repo"
                params={{ owner, repo }}
                search={{}}
              >
                {owner}/{repo}
              </Link>
            )}
          </p>
        </div>
        <div className="lyra-workspace-headingActions">
          {url && <CopyButton value={url} label="Copy link" compact />}
          {canWrite && (
            <>
              <button
                className="lyra-controls-button"
                type="button"
                aria-pressed={pinned}
                aria-label="Pin"
                title={pinned ? "Unpin" : "Pin"}
                onClick={togglePinned}
                disabled={editing.isPending}
              >
                {pinned ? <PinSlashIcon size={16} /> : <PinIcon size={16} />}
              </button>
              <button
                className="lyra-controls-button"
                type="button"
                commandfor="edit-artifact"
                command="show-modal"
              >
                <PencilIcon size={16} />
                Edit
              </button>
              <button
                className="lyra-controls-button"
                type="button"
                aria-label="Delete"
                title="Delete"
                commandfor="delete-artifact"
                command="show-modal"
              >
                <TrashIcon size={16} />
              </button>
            </>
          )}
        </div>
      </div>
      <FormError error={editing.error} />

      {database && (
        <ScrollNavigation className="lyra-workspace-tabs" label="Artifact sections" active={tab}>
          <Link
            to="/artifacts/$id"
            params={{ id }}
            search={{ tab: "page" }}
            aria-current={tab === "page" ? "page" : undefined}
          >
            <BrowserIcon size={16} />
            Page
          </Link>
          <Link
            to="/artifacts/$id"
            params={{ id }}
            search={{ tab: "data" }}
            aria-current={tab === "data" ? "page" : undefined}
          >
            <DatabaseIcon size={16} />
            Data
          </Link>
        </ScrollNavigation>
      )}

      {database && tab === "data" ? (
        <ArtifactData id={id} canWrite={canWrite} />
      ) : (
        <ArtifactPanel artifact={artifact.data} canDelete={canWrite}>
          {(version) => (
            <ArtifactComments artifact={artifact.data} version={version} canWrite={canWrite} />
          )}
        </ArtifactPanel>
      )}

      {canWrite && (
        <>
          <FormDialog
            id="edit-artifact"
            title="Edit artifact"
            formKey={artifact.data.updated_at}
            onSubmit={submitEdit}
            pending={editing.isPending}
            error={editing.error}
            submitLabel={editing.isPending ? "Saving…" : "Save"}
          >
            <Field label="Title">
              <input name="title" required maxLength={256} defaultValue={title} />
            </Field>
            <Field label="Description">
              <textarea name="description" rows={3} defaultValue={description} />
            </Field>
          </FormDialog>
          <ConfirmDialog
            id="delete-artifact"
            title={`Delete ${title}?`}
            confirm="Delete artifact"
            onConfirm={remove}
            pending={removing.isPending}
            error={removing.error}
            danger
          >
            <p>
              {artifact.data.versions.length === 1
                ? "Its page and comments will be removed, and its address will stop working."
                : `All ${artifact.data.versions.length} versions and the comments will be removed, and their addresses will stop working.`}
              {database && " Its data will be deleted too."}
            </p>
          </ConfirmDialog>
        </>
      )}
    </>
  );
}
