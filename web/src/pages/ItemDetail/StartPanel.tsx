import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { PasskeyFillIcon, PlayIcon } from "@primer/octicons-react";
import { type Item, type MachineAgent } from "@/api/generated/models";
import { challengeStart, startIssue } from "@/api/generated/lyra";
import { repositoryQueries } from "@/api/repositoryQueries";
import { AgentFields, defaultAgent } from "@/components/forms/AgentFields";
import { FormError } from "@/components/forms/FormError";
import { signWithPasskey } from "@/utils/passkeys";
import { MessageForm } from "./MessageForm";

type StartPanelProps = {
  owner: string;
  repo: string;
  item: Item;
  machine: string;
  agents: MachineAgent[];
  hasPasskey: boolean;
};

export function StartPanel({ owner, repo, item, machine, agents, hasPasskey }: StartPanelProps) {
  const queryClient = useQueryClient();
  const [choice, setChoice] = useState(defaultAgent);
  const starting = useMutation({
    mutationFn: async () => {
      const { public_key } = await challengeStart(owner, repo, item.number, {
        machine,
        title: item.title,
        body: item.body,
        ...choice,
      });
      return startIssue(owner, repo, item.number, {
        credential: await signWithPasskey(public_key),
      });
    },
    onSettled: () => queryClient.invalidateQueries(repositoryQueries(owner, repo)),
  });

  function start() {
    starting.mutate();
  }

  const { claim, start: request } = item;
  if (claim && claim.state !== "stale") {
    return (
      <section className="lyra-workspace-panel" aria-label="Start">
        <div className="lyra-workspace-panelHeading">
          <strong>
            {claim.state === "waiting" ? "Waiting for a person" : "Running"}
            {claim.holder.machine && ` on ${claim.holder.machine}`}
          </strong>
        </div>
        {hasPasskey && claim.holder.machine && claim.holder.chat && (
          <MessageForm owner={owner} repo={repo} item={item} chat={claim.holder.chat} />
        )}
      </section>
    );
  }
  if (request?.state === "waiting") {
    return (
      <section className="lyra-workspace-panel" aria-label="Start">
        <div className="lyra-workspace-panelHeading">
          <strong>Waiting for {request.machine}</strong>
        </div>
      </section>
    );
  }
  if (!machine) {
    return null;
  }
  return (
    <section className="lyra-workspace-panel" aria-label="Start">
      <div className="lyra-workspace-panelHeading">
        <div>
          <strong>{claim ? "This task already ran once" : "Ready to start"}</strong>
          {claim && (
            <p className="lyra-workspace-meta">
              It stopped{claim.holder.machine && ` on ${claim.holder.machine}`} without closing the
              issue. Check its chat before starting it again.
            </p>
          )}
          {!claim && item.message?.kind === "stop" && (
            <p className="lyra-workspace-meta">
              Stopped from Lyra. Its chat and worktree are still on {item.message.machine}; starting
              it again makes new ones.
            </p>
          )}
          {request?.state === "failed" && (
            <p className="lyra-workspace-meta">
              Couldn't start on {request.machine}: {request.reason}
            </p>
          )}
          {request?.state === "expired" && (
            <p className="lyra-workspace-meta">
              {request.machine} didn't start it within 10 minutes.
            </p>
          )}
          <FormError error={starting.error} />
        </div>
        {hasPasskey ? (
          <button
            className="lyra-workspace-primary"
            type="button"
            disabled={starting.isPending}
            onClick={start}
          >
            <PlayIcon size={16} />
            Start on {machine}
          </button>
        ) : (
          <Link className="lyra-controls-button" to="/settings" search={{ section: "passkeys" }}>
            <PasskeyFillIcon size={16} />
            Add a passkey to start it
          </Link>
        )}
      </div>
      {hasPasskey && <AgentFields agents={agents} choice={choice} onChange={setChoice} />}
      <details className="lyra-workspace-disclosure" open={/<|^ {0,3}\[[^\]]+\]:/m.test(item.body)}>
        <summary>Exact text {machine} gets</summary>
        <pre>{item.body}</pre>
      </details>
    </section>
  );
}
