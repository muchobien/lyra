import { useState, type MouseEvent } from "react";
import { DownloadIcon, TrashIcon } from "@primer/octicons-react";
import {
  getListArtifactDocumentsUrl,
  useDeleteArtifactDocument,
  useListArtifactDocuments,
} from "@/api/generated/lyra";
import { ErrorNotice } from "@/components/controls/ErrorNotice";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { ActorName } from "@/components/metadata/ActorName";
import { DateTime } from "@/components/metadata/DateTime";
import "./styles.css";

type ArtifactDataProps = { id: string; canWrite: boolean };

export function ArtifactData({ id, canWrite }: ArtifactDataProps) {
  const documents = useListArtifactDocuments(id, undefined, { query: { refetchInterval: 5000 } });
  const [deleting, setDeleting] = useState({ collection: "", document: "", revision: 0 });
  const removing = useDeleteArtifactDocument({
    mutation: {
      onSuccess: () => {
        document.querySelector<HTMLDialogElement>("#delete-document")?.close();
      },
      onSettled: () => documents.refetch(),
    },
  });

  function retry() {
    void documents.refetch();
  }

  function prepareDelete(event: MouseEvent<HTMLButtonElement>) {
    const { collection = "", document: name = "", revision } = event.currentTarget.dataset;
    removing.reset();
    setDeleting({ collection, document: name, revision: Number(revision) });
  }

  function deleteDocument() {
    const { collection, document: name, revision } = deleting;
    removing.mutate({ id, collection, document: name, params: { revision } });
  }

  if (!documents.data) {
    return documents.error ? (
      <ErrorNotice error={documents.error} retry={retry} />
    ) : (
      <output className="lyra-workspace-empty">Loading data…</output>
    );
  }

  const collections = Object.entries(Object.groupBy(documents.data, (stored) => stored.collection));
  return (
    <>
      {documents.error && <ErrorNotice error={documents.error} retry={retry} />}
      {collections.length === 0 && (
        <div className="lyra-workspace-panel">
          <p className="lyra-workspace-empty">No data yet.</p>
        </div>
      )}
      {collections.length > 0 && (
        <div className="lyra-workspace-toolbar">
          <p className="lyra-workspace-grow lyra-workspace-muted">
            {documents.data.length === 1 ? "1 document" : `${documents.data.length} documents`}
          </p>
          <a
            className="lyra-controls-button"
            href={getListArtifactDocumentsUrl(id)}
            download={`${id}-data.json`}
          >
            <DownloadIcon size={16} />
            Export JSON
          </a>
        </div>
      )}
      {collections.map(([collection, stored = []]) => (
        <section className="lyra-workspace-panel" key={collection} aria-label={collection}>
          <div className="lyra-workspace-panelHeading">
            <h2>{collection}</h2>
            <span className="lyra-workspace-count">{stored.length}</span>
          </div>
          {stored.map((entry) => (
            <div className="lyra-workspace-row lyra-artifact-data-row" key={entry.id}>
              <details className="lyra-workspace-grow">
                <summary>
                  <strong>{entry.id}</strong>{" "}
                  <span className="lyra-workspace-muted">{JSON.stringify(entry.data)}</span>
                </summary>
                <pre>{JSON.stringify(entry.data, null, 2)}</pre>
                <p className="lyra-workspace-meta">
                  Revision {entry.revision}, written{" "}
                  <DateTime value={entry.updated_at} timeStyle="short" />{" "}
                  {entry.writer.via === "page" ? (
                    "from the page"
                  ) : (
                    <>
                      by <ActorName actor={entry.writer} />
                    </>
                  )}
                </p>
              </details>
              {canWrite && (
                <button
                  className="lyra-controls-button"
                  type="button"
                  data-collection={entry.collection}
                  data-document={entry.id}
                  data-revision={entry.revision}
                  onClick={prepareDelete}
                  commandfor="delete-document"
                  command="show-modal"
                  aria-label={`Delete ${entry.collection}/${entry.id}`}
                  title="Delete document"
                >
                  <TrashIcon size={16} />
                </button>
              )}
            </div>
          ))}
        </section>
      ))}
      {canWrite && (
        <ConfirmDialog
          id="delete-document"
          title={`Delete ${deleting.collection}/${deleting.document}?`}
          confirm="Delete document"
          onConfirm={deleteDocument}
          pending={removing.isPending}
          error={removing.error}
          danger
        >
          <p>The page and agents will no longer see it. This can’t be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
