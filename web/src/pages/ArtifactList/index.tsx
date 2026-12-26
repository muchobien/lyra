import { Link } from "@tanstack/react-router";
import { BrowserIcon, PinIcon } from "@primer/octicons-react";
import { ErrorNotice } from "@/components/controls/ErrorNotice";
import { ActorName } from "@/components/metadata/ActorName";
import { DateTime } from "@/components/metadata/DateTime";
import "@/styles/controls.css";
import "@/styles/workspace.css";
import "./styles.css";
import { useConnect } from "./connect";

export function ArtifactList() {
  const { search, artifacts, visible, retry, searchChanged } = useConnect();

  return (
    <div className="lyra-artifact-list">
      <div className="lyra-workspace-heading">
        <h1 className="lyra-workspace-title">Artifacts</h1>
      </div>
      <div className="lyra-workspace-toolbar">
        <input
          className="lyra-workspace-search"
          type="search"
          aria-label="Search artifacts"
          placeholder="Search title, description or repository…"
          value={search.q || ""}
          onChange={searchChanged}
        />
      </div>

      {artifacts.error && <ErrorNotice error={artifacts.error} retry={retry} />}
      {artifacts.data && (
        <div className="lyra-workspace-panel">
          {visible.map((artifact) => {
            const [latest] = artifact.versions;
            const [owner, repo] = artifact.repo.split("/");
            return (
              <article className="lyra-workspace-row lyra-artifact-list-item" key={artifact.id}>
                <span
                  className="lyra-artifact-list-icon"
                  title={artifact.pinned ? "Pinned" : undefined}
                >
                  {artifact.pinned ? <PinIcon size={16} /> : <BrowserIcon size={16} />}
                  {artifact.pinned && <span className="lyra-controls-srOnly">Pinned</span>}
                </span>
                <div className="lyra-workspace-grow">
                  <Link
                    className="lyra-workspace-rowTitle"
                    to="/artifacts/$id"
                    params={{ id: artifact.id }}
                  >
                    {artifact.title}
                  </Link>
                  {artifact.description && (
                    <p className="lyra-workspace-muted">{artifact.description}</p>
                  )}
                  <p className="lyra-workspace-meta">
                    Version {latest.number} published <DateTime value={latest.created_at} /> by{" "}
                    <ActorName actor={latest.publisher} />
                    {artifact.repo && " · "}
                    {artifact.pull !== 0 && (
                      <Link
                        className="lyra-artifact-list-origin"
                        to="/$owner/$repo/pulls/$number"
                        params={{ owner, repo, number: artifact.pull }}
                        search={{ tab: "artifacts" }}
                      >
                        {artifact.repo}#{artifact.pull}
                      </Link>
                    )}
                    {artifact.repo && artifact.pull === 0 && (
                      <Link
                        className="lyra-artifact-list-origin"
                        to="/$owner/$repo"
                        params={{ owner, repo }}
                        search={{}}
                      >
                        {artifact.repo}
                      </Link>
                    )}
                  </p>
                </div>
              </article>
            );
          })}
          {visible.length === 0 && (
            <p className="lyra-workspace-empty">
              {search.q ? "No matching artifacts." : "No artifacts yet."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
