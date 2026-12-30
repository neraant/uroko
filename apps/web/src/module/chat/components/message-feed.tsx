import type { MessageDtoType } from "@workspace/contract/chat/chat.schema";
import { ChatKind, type ChatKindType } from "@workspace/contract/chat/chat.schema";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { CheckCheckIcon, CheckIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Fragment } from "react";
import { MessageBubble } from "@/module/chat/components/message-bubble";
import { useAuthorName } from "@/module/chat/hooks/use-author-name";

type MessageFeedProps = {
  messages: MessageDtoType[];
  kind: ChatKindType;
  readPosition: number | null;
};

export function MessageFeed({ messages, kind, readPosition }: MessageFeedProps) {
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

  return messages.map((message, index) => (
    <Fragment key={message.id}>
      {toDay(message) !== toDay(messages[index - 1]) && (
        <li className="self-center rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground">
          {toDay(message)}
        </li>
      )}
      <MessageBubble
        text={message.text}
        files={message.files}
        createdAt={message.createdAt}
        isOwn={message.isOwn}
        author={getAuthor(message)}
        status={getStatus(message)}
      />
    </Fragment>
  ));
}
