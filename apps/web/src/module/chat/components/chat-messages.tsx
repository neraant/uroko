"use client";

import { useSuspenseInfiniteQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { cn } from "@workspace/design-system/lib/utils";
import { useTranslations } from "next-intl";
import { type DragEvent, use, useState } from "react";
import { browser } from "react-dom";
import { MessageComposer } from "@/module/chat/components/message-composer";
import { MessageFeed } from "@/module/chat/components/message-feed";
import { OutgoingMessage } from "@/module/chat/components/outgoing-message";
import { useLiveChats } from "@/module/chat/hooks/use-live-chats";
import { useMarkRead } from "@/module/chat/hooks/use-mark-read";
import { useMessageFiles } from "@/module/chat/hooks/use-message-files";
import { useUnsentMessages } from "@/module/chat/hooks/use-unsent-messages";
import { isChatNotFound } from "@/module/chat/utils/chat.error";
import { chatQuery, messagesQuery } from "@/module/chat/utils/chat.query";
import { useErrorMessage } from "@/shared/error/use-error-message";

type ChatMessagesProps = {
  chatId: string;
  isActive: boolean;
};

export function ChatMessages({ chatId, isActive }: ChatMessagesProps) {
  use(browser());
  const t = useTranslations("chat.room");
  const toErrorMessage = useErrorMessage();
  const { data: chat } = useSuspenseQuery(chatQuery(chatId));
  const feed = useSuspenseInfiniteQuery(messagesQuery(chatId));
  const messages = feed.data.pages.flatMap(({ items }) => items).reverse();
  const { outgoing, send, sendAgain, discard } = useUnsentMessages(chatId, messages);
  const files = useMessageFiles();
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  useLiveChats();
  useMarkRead(chatId, isActive ? messages.findLast(({ isOwn }) => !isOwn)?.position : undefined);

  function allowDrop(event: DragEvent) {
    if (chat.canWrite && event.dataTransfer.types.includes("Files")) {
      event.preventDefault();
      setIsDraggingOver(true);
    }
  }

  function attachDropped(event: DragEvent) {
    setIsDraggingOver(false);
    if (chat.canWrite && event.dataTransfer.files.length > 0) {
      event.preventDefault();
      files.add(Array.from(event.dataTransfer.files));
    }
  }

  if (isChatNotFound(feed.error)) {
    throw feed.error;
  }
  return (
    <Column
      className="min-h-0 flex-1"
      onDragOver={allowDrop}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={attachDropped}
    >
      <div
        role="log"
        aria-label={t("messages")}
        tabIndex={0}
        className={cn(
          "flex min-h-0 flex-1 flex-col-reverse overflow-y-auto rounded-2xl border-(length:--stroke) border-border bg-card p-4 focus-ring outline-none",
          isDraggingOver && "border-primary bg-accent",
        )}
      >
        <Column as="ol" gap="sm">
          {feed.isError && (
            <li>
              <FormError>{toErrorMessage(feed.error)}</FormError>
            </li>
          )}
          {feed.hasNextPage && (
            <li className="self-center">
              <Button
                variant="outline"
                size="sm"
                disabled={feed.isFetchingNextPage}
                onClick={() => feed.fetchNextPage()}
              >
                {t("showEarlier")}
              </Button>
            </li>
          )}
          {messages.length === 0 && outgoing.length === 0 && (
            <li className="self-center py-8">
              <Typography variant="text-sm" color="muted">
                {t("empty")}
              </Typography>
            </li>
          )}
          <MessageFeed messages={messages} kind={chat.kind} readPosition={chat.readPosition} />
          {outgoing.map((message) => (
            <OutgoingMessage
              key={message.messageId}
              message={message}
              onSendAgain={() => sendAgain(message)}
              onDiscard={() => discard(message)}
            />
          ))}
        </Column>
      </div>
      {chat.canWrite ? (
        <MessageComposer files={files} onSend={send} />
      ) : (
        <Typography variant="text-sm" color="muted" align="center">
          {t("readOnly")}
        </Typography>
      )}
    </Column>
  );
}

function ChatMessagesSkeleton() {
  return (
    <Column className="min-h-0 flex-1" aria-hidden>
      <Column
        justify="end"
        padding="md"
        className="min-h-0 flex-1 rounded-2xl border-(length:--stroke) border-border bg-card"
      >
        <Skeleton className="h-12 w-56 max-w-full rounded-2xl" />
        <Skeleton className="h-12 w-40 self-end rounded-2xl" />
        <Skeleton className="h-16 w-64 max-w-full rounded-2xl" />
      </Column>
      <Skeleton className="h-10 w-full" />
    </Column>
  );
}

ChatMessages.Skeleton = ChatMessagesSkeleton;
