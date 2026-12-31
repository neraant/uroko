"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { ChatKind, type ChatListItemDtoType } from "@workspace/contract/chat/chat.schema";
import { ChatIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { UserAvatar } from "@workspace/design-system/components/ui/user-avatar";
import { UsersRoundIcon } from "lucide-react";
import Link from "next/link";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { useLiveChats } from "@/module/chat/hooks/use-live-chats";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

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

const toPreview = ({ text, fileNames }: NonNullable<ChatListItemDtoType["lastMessage"]>) =>
  text === "" ? fileNames.join(", ") : text;

function ChatListItem({ chat: { id, kind, title, lastMessage, unreadCount } }: { chat: ChatListItemDtoType }) {
  const t = useTranslations("chat.list");
  const format = useFormatter();
  const today = format.dateTime(useNow(), "date");
  const day = lastMessage && format.dateTime(lastMessage.createdAt, "date");

  return (
    <li>
      <Link href={`${routes.chats}/${id}`} className="block rounded-2xl focus-ring outline-none">
        <Card className="transition-colors hover:bg-muted">
          <Row wrap={false}>
            <UserAvatar name={title} className="size-10" />
            <Column gap="xs" minWidth="0" className="flex-1">
              <Row gap="sm" justify="between" wrap={false}>
                <Row gap="xs" minWidth="0" wrap={false}>
                  {kind === ChatKind.Group && (
                    <UsersRoundIcon role="img" aria-label={t("group")} className="size-4 shrink-0" />
                  )}
                  <Typography as="h2" variant="label" truncate>
                    {title}
                  </Typography>
                </Row>
                {lastMessage && (
                  <time
                    dateTime={lastMessage.createdAt.toISOString()}
                    className="shrink-0 text-xs text-muted-foreground"
                  >
                    {day === today ? format.dateTime(lastMessage.createdAt, "time") : day}
                  </time>
                )}
              </Row>
              <Row gap="sm" justify="between" wrap={false}>
                <Typography as="span" variant="text-sm" color="muted" truncate>
                  {lastMessage
                    ? lastMessage.isOwn
                      ? t("you", { text: toPreview(lastMessage) })
                      : toPreview(lastMessage)
                    : t("noMessages")}
                </Typography>
                {unreadCount > 0 && (
                  <Badge>
                    <span aria-hidden>{unreadCount}</span>
                    <span className="sr-only">{t("unread", { count: unreadCount })}</span>
                  </Badge>
                )}
              </Row>
            </Column>
          </Row>
        </Card>
      </Link>
    </li>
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
