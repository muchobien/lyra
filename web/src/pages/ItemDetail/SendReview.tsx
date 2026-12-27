import { type ChangeEvent, type SubmitEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PaperAirplaneIcon } from "@primer/octicons-react";
import { type Item, type RenderedReview } from "@/api/generated/models";
import { challengeReviewMessage, sendReviewMessage } from "@/api/generated/lyra";
import { repositoryQueries } from "@/api/repositoryQueries";
import { Field } from "@/components/forms/Field";
import { FormDialog } from "@/components/forms/FormDialog";
import { signWithPasskey } from "@/utils/passkeys";
import "./styles.css";

type SendReviewProps = {
  owner: string;
  repo: string;
  item: Item;
  review: RenderedReview;
  machine: string;
};

export function SendReview({ owner, repo, item, review, machine }: SendReviewProps) {
  const queryClient = useQueryClient();
  const [edited, setEdited] = useState<string | null>(null);
  const id = `send-review-${review.id}`;
  const text =
    edited ??
    [
      `Review of commit ${review.commit_sha.slice(0, 7)}: ${review.state.replace("_", " ")}`,
      review.body,
      ...review.comments.map(
        (comment) =>
          `${comment.path}:${comment.line}${comment.side === "old" ? " (before the change)" : ""}\n${comment.body}`,
      ),
    ]
      .filter(Boolean)
      .join("\n\n");

  const sending = useMutation({
    mutationFn: async () => {
      const { public_key } = await challengeReviewMessage(owner, repo, item.number, {
        review: review.id,
        body: text,
      });
      return sendReviewMessage(owner, repo, item.number, {
        credential: await signWithPasskey(public_key),
      });
    },
    onSuccess: () => {
      document.querySelector<HTMLDialogElement>(`#${id}`)?.close();
      setEdited(null);
    },
    onSettled: () => queryClient.invalidateQueries(repositoryQueries(owner, repo)),
  });

  function textChanged(event: ChangeEvent<HTMLTextAreaElement>) {
    setEdited(event.currentTarget.value);
  }

  function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    sending.mutate();
  }

  const message = item.message?.review === review.id ? item.message : undefined;
  return (
    <div className="lyra-send-review">
      {message && (
        <p className="lyra-workspace-meta">
          {message.state === "waiting" && `Waiting for ${machine}.`}
          {message.state === "sent" && `Sent to ${machine}.`}
          {message.state === "failed" && `Not sent: ${message.reason}`}
          {message.state === "expired" && `Not sent: ${machine} didn't take it within 10 minutes.`}
        </p>
      )}
      <button
        className="lyra-controls-button"
        type="button"
        commandfor={id}
        command="show-modal"
        disabled={item.message?.state === "waiting"}
      >
        <PaperAirplaneIcon size={16} />
        Send to {machine}
      </button>
      <FormDialog
        id={id}
        title={`Send this review to ${machine}`}
        description={
          <p className="lyra-workspace-meta">
            It goes to the chat that opened the pull request, or to a new one if that can't
            continue. The agent may push to the branch and comment, but not merge.
          </p>
        }
        onSubmit={send}
        pending={sending.isPending}
        error={sending.error}
        submitLabel={sending.isPending ? "Sending…" : "Send"}
        submitDisabled={!text.trim()}
      >
        <Field label="Review">
          <textarea rows={10} maxLength={10000} value={text} onChange={textChanged} />
        </Field>
      </FormDialog>
    </div>
  );
}
