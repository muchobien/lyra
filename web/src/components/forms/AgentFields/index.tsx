import { type ChangeEvent } from "react";
import { type MachineAgent } from "@/api/generated/models";
import { Field } from "@/components/forms/Field";
import "./styles.css";

export type AgentChoice = { agent: string; model: string; effort: string };

export const defaultAgent: AgentChoice = { agent: "", model: "", effort: "" };

type AgentFieldsProps = {
  agents: MachineAgent[];
  choice: AgentChoice;
  onChange: (choice: AgentChoice) => void;
};

export function AgentFields({ agents, choice, onChange }: AgentFieldsProps) {
  const agent = agents.find((entry) => entry.name === choice.agent);
  const model = agent?.models.find((entry) => entry.id === choice.model);

  function agentChanged(event: ChangeEvent<HTMLSelectElement>) {
    onChange({ agent: event.currentTarget.value, model: "", effort: "" });
  }

  function modelChanged(event: ChangeEvent<HTMLSelectElement>) {
    onChange({ ...choice, model: event.currentTarget.value, effort: "" });
  }

  function effortChanged(event: ChangeEvent<HTMLSelectElement>) {
    onChange({ ...choice, effort: event.currentTarget.value });
  }

  if (agents.length === 0) {
    return null;
  }
  return (
    <div className="lyra-agent-fields">
      <Field label="Agent">
        <select className="lyra-controls-select" value={choice.agent} onChange={agentChanged}>
          <option value="">Default</option>
          {agents.map((entry) => (
            <option key={entry.name} value={entry.name}>
              {entry.name}
            </option>
          ))}
        </select>
      </Field>
      {agent && (
        <Field label="Model">
          <select className="lyra-controls-select" value={choice.model} onChange={modelChanged}>
            <option value="">Default</option>
            {agent.models.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      {model && model.efforts.length > 0 && (
        <Field label="Effort">
          <select className="lyra-controls-select" value={choice.effort} onChange={effortChanged}>
            <option value="">Default</option>
            {model.efforts.map((effort) => (
              <option key={effort} value={effort}>
                {effort}
              </option>
            ))}
          </select>
        </Field>
      )}
    </div>
  );
}
