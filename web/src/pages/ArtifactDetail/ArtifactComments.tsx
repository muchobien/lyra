import { useContext, type MouseEvent, type SubmitEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { PasskeyFillIcon } from "@primer/octicons-react";
import { IdentityContext, type Artifact, type ArtifactComment, type ArtifactVersion } from "@/api";
import { type ArtifactMessageTerms } from "@/api/generated/models";
import {
  challengeArtifactMessage,
  sendArtifactMessage,
  useCommentArtifact,
  useListArtifactComments,
} from "@/api/generated/lyra";
import { ErrorNotice } from "@/components/controls/ErrorNotice";
import { FormError } from "@/components/forms/FormError";
import { MarkdownEditor } from "@/components/markdown/MarkdownEditor";
import { RichText } from "@/components/markdown/RichText";
import { ActorName } from "@/components/metadata/ActorName";
import { DateTime } from "@/components/metadata/DateTime";
import { useDraft } from "@/hooks/useDraft";
import { signWithPasskey } from "@/utils/passkeys";
import "./styles.css";

type ArtifactCommentsProps = { artifact: Artifact; version: ArtifactVersion; canWrite: boolean };

function isWaiting(comment: ArtifactComment) {
  return comment.message?.state === "waiting";
}

export function ArtifactComments({ artifact, version, canWrite }: ArtifactCommentsProps) {
  const { id } = artifact;
  const { chat, machine } = artifact.versions[0].publisher;
  const identity = useContext(IdentityContext);
  const draft = useDraft(`artifacts/${id}/comment`);
  const comments = useListArtifactComments(id, {
    query: { refetchInterval: (query) => query.state.data?.some(isWaiting) && 10_000 },
  });
  const commenting = useCommentArtifact({
    mutation: { onSuccess: draft.clear, onSettled: () => comments.refetch() },
  });
  const sending = useMutation({
    mutationFn: async (terms: ArtifactMessageTerms) => {
      const { public_key } = await challengeArtifactMessage(id, terms);
      return sendArtifactMessage(id, { credential: await signWithPasskey(public_key) });
    },
    onSuccess: (_sent, terms) => {
      if (terms.body) {
        draft.clear();
      }
    },
    onSettled: () => comments.refetch(),
  });

  function retry() {
    void comments.refetch();
  }

  function submitComment(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    sending.reset();
    commenting.mutate({ id, data: { body: draft.value, version: version.number } });
  }

  function sendNew() {
    commenting.reset();
    sending.mutate({ chat: chat!, body: draft.value, version: version.number });
  }

  function sendAgain(event: MouseEvent<HTMLButtonElement>) {
    commenting.reset();
    sending.mutate({ chat: chat!, comment: Number(event.currentTarget.value) });
  }

  if (!comments.data) {
    return comments.error ? (
      <ErrorNotice error={comments.error} retry={retry} />
    ) : (
      <output className="lyra-workspace-empty">Loading comments…</output>
    );
  }

  const canSend = canWrite && !!chat && !!machine;
  const waiting = comments.data.some(isWaiting);
  const pending = commenting.isPending || sending.isPending;
  return (
    <section aria-label="Comments">
      {comments.data.map(({ id: number, author, message, ...comment }) => (
        <article className="lyra-workspace-panel" key={number} id={`comment-${number}`}>
          <div className="lyra-workspace-panelHeading">
            <ActorName actor={author} />
            <span className="lyra-workspace-meta">
              Version {comment.version}
              {!artifact.versions.some((entry) => entry.id === comment.version_id) && " (deleted)"}
              {" · "}
              <DateTime value={comment.created_at} />
            </span>
          </div>
          <RichText source={comment.body} />
          {(message ||
            (canSend && author.user === identity?.actor.user && !author.agent && !author.chat)) && (
            <div className="lyra-artifact-comment-message">
              {message && (
                <p className="lyra-workspace-meta">
                  {message.state === "waiting" && `Waiting for ${message.machine}.`}
                  {message.state === "sent" && `Sent to ${message.machine}.`}
                  {message.state === "failed" && `Not sent: ${message.reason}`}
                  {message.state === "expired" &&
                    `Not sent: ${message.machine} didn't take it within 10 minutes.`}
                </p>
              )}
              {canSend && message?.state !== "waiting" && (
                <button
                  className="lyra-controls-button"
                  type="button"
                  value={number}
                  onClick={sendAgain}
                  disabled={pending || waiting}
                >
                  <PasskeyFillIcon size={16} />
                  {message ? "Send again" : `Send to ${machine}`}
                </button>
              )}
            </div>
          )}
        </article>
      ))}
      {canWrite && (
        <form onSubmit={submitComment}>
          <MarkdownEditor
            id="artifact-comment"
            label={`Comment on version ${version.number}`}
            value={draft.value}
            onChange={draft.setValue}
            maxLength={10_000}
            required
          />
          <FormError error={commenting.error || sending.error} />
          <div className="lyra-workspace-actions">
            <button
              className={canSend ? "lyra-controls-button" : "lyra-workspace-primary"}
              type="submit"
              disabled={pending || !draft.value.trim()}
            >
              Comment
            </button>
            {canSend && (
              <button
                className="lyra-workspace-primary"
                type="button"
                onClick={sendNew}
                disabled={pending || waiting || !draft.value.trim()}
              >
                <PasskeyFillIcon size={16} />
                Send to {machine}
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
