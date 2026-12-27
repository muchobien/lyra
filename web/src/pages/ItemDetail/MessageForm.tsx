import { type ChangeEvent, type SubmitEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PasskeyFillIcon, StopIcon } from "@primer/octicons-react";
import { type Item, type MessageTerms } from "@/api/generated/models";
import { challengeMessage, sendMessage } from "@/api/generated/lyra";
import { repositoryQueries } from "@/api/repositoryQueries";
import { Field } from "@/components/forms/Field";
import { FormError } from "@/components/forms/FormError";
import { signWithPasskey } from "@/utils/passkeys";
import "./styles.css";

type MessageFormProps = { owner: string; repo: string; item: Item; chat: string };

export function MessageForm({ owner, repo, item, chat }: MessageFormProps) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const sending = useMutation({
    mutationFn: async (terms: MessageTerms) => {
      const { public_key } = await challengeMessage(owner, repo, item.number, terms);
      return sendMessage(owner, repo, item.number, {
        credential: await signWithPasskey(public_key),
      });
    },
    onSuccess: () => setText(""),
    onSettled: () => queryClient.invalidateQueries(repositoryQueries(owner, repo)),
  });

  function textChanged(event: ChangeEvent<HTMLTextAreaElement>) {
    setText(event.currentTarget.value);
  }

  function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    sending.mutate({ chat, kind: "message", body: text });
  }

  function stop() {
    sending.mutate({ chat, kind: "stop" });
  }

  const { claim, message } = item;
  const waiting = message?.state === "waiting";
  const what = message?.kind === "stop" ? "Stop" : "Your message";
  return (
    <form className="lyra-message-form" onSubmit={send}>
      <Field label="Message to its chat">
        <textarea rows={3} maxLength={10000} value={text} onChange={textChanged} />
      </Field>
      {claim?.state === "waiting" && (
        <p className="lyra-workspace-meta">
          It asked a question. Answer that in its chat first: it reads messages and Stop after that.
        </p>
      )}
      {message && (
        <p className="lyra-workspace-meta">
          {waiting && `${what} is waiting for ${message.machine}.`}
          {message.state === "sent" && `${what} was sent.`}
          {message.state === "failed" && `${what} wasn't sent: ${message.reason}`}
          {message.state === "expired" &&
            `${what} wasn't sent: ${message.machine} didn't take it within 10 minutes.`}
        </p>
      )}
      <FormError error={sending.error} />
      <div className="lyra-workspace-actions">
        <button
          className="lyra-controls-button"
          type="button"
          disabled={sending.isPending || (waiting && message.kind === "stop")}
          onClick={stop}
        >
          <StopIcon size={16} />
          Stop
        </button>
        <button
          className="lyra-workspace-primary"
          type="submit"
          disabled={sending.isPending || waiting || !text.trim()}
        >
          <PasskeyFillIcon size={16} />
          Send
        </button>
      </div>
    </form>
  );
}
