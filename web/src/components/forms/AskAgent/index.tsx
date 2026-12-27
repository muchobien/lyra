import { type ChangeEvent, type SubmitEvent, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { PlayIcon } from "@primer/octicons-react";
import { challengeTask, createTask, useListMachines } from "@/api/generated/lyra";
import { AgentFields, defaultAgent } from "@/components/forms/AgentFields";
import { Field } from "@/components/forms/Field";
import { FormDialog } from "@/components/forms/FormDialog";
import { signWithPasskey } from "@/utils/passkeys";

type AskAgentProps = {
  id: string;
  repository: string;
  label: string;
  title: string;
  task: string;
};

export function AskAgent({ id, repository, label, title, task }: AskAgentProps) {
  const navigate = useNavigate();
  const machines = useListMachines();
  const [chosen, setChosen] = useState("");
  const [choice, setChoice] = useState(defaultAgent);
  const [edited, setEdited] = useState<string | null>(null);
  const able = (machines.data || []).filter((entry) =>
    entry.repos.some(({ repo }) => repo === repository),
  );
  const machine = able.find((entry) => entry.name === chosen) || able[0];
  const text = edited ?? task;

  const asking = useMutation({
    mutationFn: async () => {
      const [owner, repo] = machine.inbox.split("/");
      const checkout = machine.repos.find((entry) => entry.repo === repository)?.checkout;
      const { public_key } = await challengeTask(owner, repo, {
        machine: machine.name,
        title,
        body: `repo: ${checkout}\n\n${text}`,
        ...choice,
      });
      return createTask(owner, repo, { credential: await signWithPasskey(public_key) });
    },
    onSuccess: ({ repo: inbox, number }) => {
      document.querySelector<HTMLDialogElement>(`#${id}`)?.close();
      const [owner, repo] = inbox.split("/");
      void navigate({
        to: "/$owner/$repo/issues/$number",
        params: { owner, repo, number },
        search: {},
      });
    },
  });

  function machineChanged(event: ChangeEvent<HTMLSelectElement>) {
    setChosen(event.currentTarget.value);
    setChoice(defaultAgent);
  }

  function textChanged(event: ChangeEvent<HTMLTextAreaElement>) {
    setEdited(event.currentTarget.value);
  }

  function ask(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    asking.mutate();
  }

  if (!machine) {
    return null;
  }
  return (
    <>
      <button className="lyra-controls-button" type="button" commandfor={id} command="show-modal">
        <PlayIcon size={16} />
        {label}
      </button>
      <FormDialog
        id={id}
        title={title}
        description={
          <p className="lyra-workspace-meta">
            Opens an issue in {machine.inbox} and starts it with your passkey.
          </p>
        }
        onSubmit={ask}
        pending={asking.isPending}
        error={asking.error}
        submitLabel={asking.isPending ? "Starting…" : `Start on ${machine.name}`}
        submitDisabled={!text.trim()}
      >
        {able.length > 1 && (
          <Field label="Machine">
            <select className="lyra-controls-select" value={machine.name} onChange={machineChanged}>
              {able.map((entry) => (
                <option key={entry.name} value={entry.name}>
                  {entry.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <AgentFields agents={machine.agents} choice={choice} onChange={setChoice} />
        <Field label="Task">
          <textarea rows={10} value={text} onChange={textChanged} />
        </Field>
      </FormDialog>
    </>
  );
}
