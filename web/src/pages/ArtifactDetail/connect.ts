import { useContext, type SubmitEvent } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { IdentityContext } from "@/api";
import {
  getGetArtifactQueryKey,
  getListArtifactsQueryKey,
  useDeleteArtifact,
  useEditArtifact,
  useGetArtifact,
} from "@/api/generated/lyra";
import { formValue } from "@/utils/forms";

export type ArtifactDetailProps = { id: string };

export function useConnect({ id }: ArtifactDetailProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const identity = useContext(IdentityContext);
  const { tab = "page" } = useSearch({ from: "/artifacts/$id" });
  const artifact = useGetArtifact(id);

  const canWrite =
    !!identity &&
    identity.scope !== "read" &&
    (!identity.repos.length || identity.repos.includes(artifact.data?.repo || ""));

  const editing = useEditArtifact({
    mutation: {
      onSuccess: async () => {
        document.querySelector<HTMLDialogElement>("#edit-artifact")?.close();
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetArtifactQueryKey(id) }),
          queryClient.invalidateQueries({ queryKey: getListArtifactsQueryKey() }),
        ]);
      },
    },
  });

  const removing = useDeleteArtifact({
    mutation: {
      onSuccess: async () => {
        document.querySelector<HTMLDialogElement>("#delete-artifact")?.close();
        await navigate({ to: "/artifacts", search: {} });
        queryClient.removeQueries({ queryKey: getGetArtifactQueryKey(id) });
        await queryClient.invalidateQueries({ queryKey: getListArtifactsQueryKey() });
      },
    },
  });

  function retry() {
    void artifact.refetch();
  }

  function togglePinned() {
    editing.mutate({ id, data: { pinned: !artifact.data?.pinned } });
  }

  function submitEdit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    editing.mutate({
      id,
      data: { title: formValue(form, "title"), description: formValue(form, "description") },
    });
  }

  function remove() {
    removing.mutate({ id });
  }

  return { artifact, tab, canWrite, editing, removing, retry, togglePinned, submitEdit, remove };
}
