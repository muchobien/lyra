import { useState, type ChangeEvent } from "react";
import { type Artifact } from "@/api";

export type ArtifactPanelProps = { artifact: Artifact; head?: string };

export function useLogic({ artifact }: Pick<ArtifactPanelProps, "artifact">) {
  const [selected, setSelected] = useState("");
  const [latest] = artifact.versions;
  const version = artifact.versions.find((entry) => entry.id === selected) || latest;

  function versionChanged(event: ChangeEvent<HTMLSelectElement>) {
    setSelected(event.target.value === latest.id ? "" : event.target.value);
  }

  return { latest, version, versionChanged };
}
