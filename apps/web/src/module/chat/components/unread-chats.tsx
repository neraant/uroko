"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { ChatListItem } from "@/module/chat/components/chat-list-item";
import { useLiveChats } from "@/module/chat/hooks/use-live-chats";
import { orpc } from "@/shared/orpc/orpc.client";

export function UnreadChats() {
  use(browser());
  const t = useTranslations("chat.list");
  const { data } = useSuspenseQuery(orpc.chat.list.queryOptions());
  useLiveChats();
  const unread = data.items.filter(({ unreadCount }) => unreadCount > 0);

  if (unread.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("allRead")}
      </Typography>
    );
  }
  return (
    <Column as="ul" gap="sm">
      {unread.map((chat) => (
        <ChatListItem key={chat.id} chat={chat} />
      ))}
    </Column>
  );
}

function UnreadChatsSkeleton() {
  return <Skeleton className="h-20 w-full rounded-2xl" aria-hidden />;
}

UnreadChats.Skeleton = UnreadChatsSkeleton;
