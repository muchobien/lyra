import { type Actor } from "@/api";
import "@/styles/workspace.css";

type ActorProps = { actor: Actor };

export function ActorName({ actor }: ActorProps) {
  const machine = actor.machine ? ` on ${actor.machine}` : "";
  return (
    <span
      title={actor.agent ? `${actor.agent}${machine} for ${actor.user}` : `${actor.user}${machine}`}
    >
      {actor.agent ? (
        <>
          <strong>{actor.agent}</strong>
          <span className="lyra-workspace-muted">{machine} for </span>
          {actor.user}
        </>
      ) : (
        <>
          {actor.user}
          <span className="lyra-workspace-muted">{machine}</span>
        </>
      )}
    </span>
  );
}
