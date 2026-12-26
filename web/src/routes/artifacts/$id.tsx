import { createFileRoute } from "@tanstack/react-router";
import { ArtifactDetail } from "@/pages/ArtifactDetail";
import { getGetArtifactQueryOptions } from "@/api/generated/lyra";
import { loadQuery } from "@/routing/load";

export const Route = createFileRoute("/artifacts/$id")({
  loader: async ({ context, params: { id } }) => {
    await loadQuery(context.queryClient, getGetArtifactQueryOptions(id));
  },
  remountDeps: ({ params }) => params,
  component: () => <ArtifactDetail id={Route.useParams().id} />,
});
