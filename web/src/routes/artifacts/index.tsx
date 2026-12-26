import { createFileRoute } from "@tanstack/react-router";
import { ArtifactList } from "@/pages/ArtifactList";
import { searchValues } from "@/routing/search";
import { getListArtifactsQueryOptions } from "@/api/generated/lyra";
import { loadQuery } from "@/routing/load";

export const Route = createFileRoute("/artifacts/")({
  validateSearch: (search: Record<string, unknown>) => searchValues(search, ["q"]),
  loader: async ({ context }) => {
    await loadQuery(context.queryClient, getListArtifactsQueryOptions());
  },
  head: () => ({ meta: [{ title: "Artifacts · Lyra" }] }),
  component: ArtifactList,
});
