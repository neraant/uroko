import type { MessageDtoType } from "@workspace/contract/chat/chat.schema";
import { ChatKind, type ChatKindType } from "@workspace/contract/chat/chat.schema";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { CheckCheckIcon, CheckIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { MessageBubble } from "@/module/chat/components/message-bubble";
import { OutgoingMessageStatus } from "@/module/chat/components/outgoing-message-status";
import { UnsentMessageActions } from "@/module/chat/components/unsent-message-actions";
import { useAuthorName } from "@/module/chat/hooks/use-author-name";
import type { OutgoingMessageType } from "@/module/chat/hooks/use-unsent-messages";

type MessageFeedProps = {
  messages: MessageDtoType[];
  outgoing: OutgoingMessageType[];
  kind: ChatKindType;
  readPosition: number | null;
  onSendAgain: (message: OutgoingMessageType) => void;
  onDiscard: (message: OutgoingMessageType) => void;
};

export function MessageFeed({ messages, outgoing, kind, readPosition, onSendAgain, onDiscard }: MessageFeedProps) {
  const t = useTranslations("chat.message");
  const format = useFormatter();
  const toAuthorName = useAuthorName();
  const toDay = (message: MessageDtoType | undefined) => message && format.dateTime(message.createdAt, "date");

  function getAuthor({ isOwn, author }: MessageDtoType): string | undefined {
    const isObvious = isOwn || (kind === ChatKind.Direct && author !== null && author.role !== UserRole.Admin);
    return isObvious ? undefined : toAuthorName(author);
  }

  function getStatus({ isOwn, position }: MessageDtoType) {
    if (!isOwn || readPosition === null) {
      return undefined;
    }
    return position <= readPosition ? (
      <CheckCheckIcon role="img" aria-label={t("read")} className="size-3.5" />
    ) : (
      <CheckIcon role="img" aria-label={t("sent")} className="size-3.5" />
    );
  }

  const sentItems = messages.flatMap((message, index) => [
    toDay(message) !== toDay(messages[index - 1]) && (
      <li
        key={`day-${message.id}`}
        className="self-center rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground"
      >
        {toDay(message)}
      </li>
    ),
    <MessageBubble
      key={message.id}
      text={message.text}
      files={message.files}
      createdAt={message.createdAt}
      isOwn={message.isOwn}
      author={getAuthor(message)}
      status={getStatus(message)}
    />,
  ]);
  const outgoingItems = outgoing.map((message) => (
    <MessageBubble
      key={message.messageId}
      text={message.text}
      files={message.files}
      createdAt={message.createdAt}
      isOwn
      status={<OutgoingMessageStatus isSending={message.isSending} />}
    >
      {!message.isSending && (
        <UnsentMessageActions
          errorText={message.errorText}
          onSendAgain={() => onSendAgain(message)}
          onDiscard={() => onDiscard(message)}
        />
      )}
    </MessageBubble>
  ));

  return [...sentItems, ...outgoingItems];
}
