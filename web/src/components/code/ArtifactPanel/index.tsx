import { Link } from "@tanstack/react-router";
import { LinkExternalIcon, TrashIcon } from "@primer/octicons-react";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { ActorName } from "@/components/metadata/ActorName";
import { DateTime } from "@/components/metadata/DateTime";
import "@/styles/controls.css";
import "@/styles/workspace.css";
import "./styles.css";
import { useLogic, type ArtifactPanelProps } from "./logic";

export function ArtifactPanel({ artifact, head, canDelete = false, children }: ArtifactPanelProps) {
  const { latest, version, removing, versionChanged, removeVersion } = useLogic({ artifact });
  const [owner, repo] = artifact.repo.split("/");
  return (
    <>
      <section className="lyra-workspace-panel" aria-label={artifact.title}>
        <div className="lyra-workspace-panelHeading lyra-artifact-panel-heading">
          <div className="lyra-workspace-grow">
            {head && (
              <h2>
                <Link to="/artifacts/$id" params={{ id: artifact.id }}>
                  {artifact.title}
                </Link>{" "}
                {version.commit !== head && (
                  <span
                    className="lyra-workspace-label lyra-artifact-panel-outdated"
                    title={`The pull request’s head is ${head.slice(0, 7)}`}
                  >
                    Outdated
                  </span>
                )}
              </h2>
            )}
            <p className="lyra-workspace-meta">
              <ActorName actor={version.publisher} /> published{" "}
              <DateTime value={version.created_at} />
              {version.commit && (
                <>
                  {" "}
                  for{" "}
                  <Link
                    className="lyra-artifact-panel-commit"
                    to="/$owner/$repo/commit/$sha"
                    params={{ owner, repo, sha: version.commit }}
                    search={{}}
                  >
                    <code>{version.commit.slice(0, 7)}</code>
                  </Link>
                </>
              )}
              {version.note && ` · ${version.note}`}
            </p>
          </div>
          <select
            className="lyra-controls-select"
            aria-label={`Version of ${artifact.title}`}
            value={version.id}
            onChange={versionChanged}
          >
            {artifact.versions.map((entry) => (
              <option key={entry.id} value={entry.id}>
                Version {entry.number}
                {entry.id === latest.id && " (latest)"}
              </option>
            ))}
          </select>
          {version.url && (
            <a
              className="lyra-controls-button"
              href={version.id === latest.id ? artifact.url : version.url}
              target="_blank"
              rel="noreferrer"
            >
              <LinkExternalIcon size={16} />
              Open
            </a>
          )}
          {canDelete && artifact.versions.length > 1 && (
            <button
              className="lyra-controls-button"
              type="button"
              aria-label={`Delete version ${version.number}`}
              title={`Delete version ${version.number}`}
              commandfor="delete-version"
              command="show-modal"
            >
              <TrashIcon size={16} />
            </button>
          )}
        </div>
        {version.url ? (
          <iframe
            key={version.id}
            className="lyra-artifact-panel-page"
            src={artifact.database && version.id === latest.id ? artifact.url : version.url}
            title={artifact.title}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-downloads allow-popups allow-popups-to-escape-sandbox"
            allow="fullscreen; clipboard-write"
          />
        ) : (
          <p className="lyra-workspace-empty">This server isn’t serving artifact pages.</p>
        )}
        {canDelete && (
          <ConfirmDialog
            id="delete-version"
            title={`Delete version ${version.number}?`}
            confirm="Delete version"
            onConfirm={removeVersion}
            pending={removing.isPending}
            error={removing.error}
            danger
          >
            <p>
              Its address will stop working.
              {version.id === latest.id &&
                ` The artifact will serve version ${artifact.versions[1]?.number} instead.`}
            </p>
          </ConfirmDialog>
        )}
      </section>
      {children?.(version)}
    </>
  );
}
