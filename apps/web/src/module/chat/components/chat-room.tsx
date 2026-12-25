"use client";

import { useSuspenseInfiniteQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { MessageComposer } from "@/module/chat/components/message-composer";
import { MessageFeed } from "@/module/chat/components/message-feed";
import { OutgoingMessage } from "@/module/chat/components/outgoing-message";
import { useLiveChats } from "@/module/chat/hooks/use-live-chats";
import { useMarkRead } from "@/module/chat/hooks/use-mark-read";
import { useUnsentMessages } from "@/module/chat/hooks/use-unsent-messages";
import { isChatNotFound } from "@/module/chat/utils/chat.error";
import { chatQuery, messagesQuery } from "@/module/chat/utils/chat.query";
import { useErrorMessage } from "@/shared/error/use-error-message";

type ChatRoomProps = {
  chatId: string;
};

/** Fills the height of its parent, so a page and a call panel can both hold it. */
export function ChatRoom({ chatId }: ChatRoomProps) {
  use(browser());
  const t = useTranslations("chat.room");
  const toErrorMessage = useErrorMessage();
  const { data: chat } = useSuspenseQuery(chatQuery(chatId));
  const feed = useSuspenseInfiniteQuery(messagesQuery(chatId));
  const messages = feed.data.pages.flatMap(({ items }) => items).reverse();
  const { outgoing, send, sendAgain, discard } = useUnsentMessages(chatId, messages);
  useLiveChats();
  useMarkRead(chatId, messages.findLast(({ isOwn }) => !isOwn)?.position);

  if (isChatNotFound(feed.error)) {
    // The user has lost access while the chat was open, so what is loaded must not stay on the screen.
    throw feed.error;
  }
  return (
    <Column className="min-h-0 flex-1">
      {/* The reversed column keeps the newest message in view and does not jump when older ones are added. */}
      <div
        role="log"
        aria-label={t("messages")}
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto rounded-2xl border-(length:--stroke) border-border bg-card p-4 focus-ring outline-none"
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
        <MessageComposer onSend={send} />
      ) : (
        <Typography variant="text-sm" color="muted" align="center">
          {t("readOnly")}
        </Typography>
      )}
    </Column>
  );
}

function ChatRoomSkeleton() {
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

ChatRoom.Skeleton = ChatRoomSkeleton;
