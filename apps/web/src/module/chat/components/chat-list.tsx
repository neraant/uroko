"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { ChatIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { ChatListItem } from "@/module/chat/components/chat-list-item";
import { useLiveChats } from "@/module/chat/hooks/use-live-chats";
import { orpc } from "@/shared/orpc/orpc.client";

const SKELETON_ROWS = 4;

export function ChatList() {
  use(browser());
  const t = useTranslations("chat.list");
  const { data } = useSuspenseQuery(orpc.chat.list.queryOptions());
  useLiveChats();

  if (data.items.length === 0) {
    return (
      <EmptyState illustration={<ChatIllustration />} title={t("empty.title")} description={t("empty.description")} />
    );
  }
  return (
    <Column as="ul" gap="sm">
      {data.items.map((chat) => (
        <ChatListItem key={chat.id} chat={chat} />
      ))}
    </Column>
  );
}

function ChatListSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Card key={index}>
          <Row wrap={false}>
            <Skeleton className="size-10 rounded-full" />
            <Column gap="sm" className="flex-1">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-full max-w-64" />
            </Column>
          </Row>
        </Card>
      ))}
    </Column>
  );
}

ChatList.Skeleton = ChatListSkeleton;
