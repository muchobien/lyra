import { useState, type ChangeEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { type Artifact, type ArtifactVersion } from "@/api";
import {
  getGetArtifactQueryKey,
  getListArtifactsQueryKey,
  useDeleteArtifactVersion,
} from "@/api/generated/lyra";

export type ArtifactPanelProps = {
  artifact: Artifact;
  head?: string;
  canDelete?: boolean;
  children?: (version: ArtifactVersion) => ReactNode;
};

export function useLogic({ artifact }: Pick<ArtifactPanelProps, "artifact">) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState("");
  const [latest] = artifact.versions;
  const version = artifact.versions.find((entry) => entry.id === selected) || latest;

  const removing = useDeleteArtifactVersion({
    mutation: {
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetArtifactQueryKey(artifact.id) }),
          queryClient.invalidateQueries({ queryKey: getListArtifactsQueryKey() }),
        ]);
        document.querySelector<HTMLDialogElement>("#delete-version")?.close();
        setSelected("");
      },
    },
  });

  function versionChanged(event: ChangeEvent<HTMLSelectElement>) {
    setSelected(event.target.value === latest.id ? "" : event.target.value);
    removing.reset();
  }

  function removeVersion() {
    removing.mutate({ id: artifact.id, number: version.number });
  }

  return { latest, version, removing, versionChanged, removeVersion };
}
