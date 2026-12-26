import { type ChangeEvent } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useListArtifacts } from "@/api/generated/lyra";

export function useConnect() {
  const search = useSearch({ from: "/artifacts/" });
  const navigate = useNavigate({ from: "/artifacts/" });
  const artifacts = useListArtifacts();

  const query = (search.q || "").toLowerCase();
  const visible =
    artifacts.data?.filter((artifact) =>
      `${artifact.title} ${artifact.description} ${artifact.repo}#${artifact.pull} ${artifact.id}`
        .toLowerCase()
        .includes(query),
    ) || [];

  function retry() {
    void artifacts.refetch();
  }

  function searchChanged(event: ChangeEvent<HTMLInputElement>) {
    void navigate({ search: { q: event.target.value }, replace: true, resetScroll: false });
  }

  return { search, artifacts, visible, retry, searchChanged };
}
