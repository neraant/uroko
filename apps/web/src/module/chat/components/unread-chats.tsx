"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { ChatKind } from "@workspace/contract/chat/chat.schema";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { useLiveChats } from "@/module/chat/hooks/use-live-chats";
import { LinkRow, LinkRows } from "@/shared/layout/link-rows";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const SHOWN_CHATS = 5;

export function UnreadChats() {
  use(browser());
  const t = useTranslations("chat");
  const { data } = useSuspenseQuery(orpc.chat.list.queryOptions({ staleTime: 0 }));
  useLiveChats();
  const unread = data.items.filter(({ unreadCount }) => unreadCount > 0);

  if (unread.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("unread.empty")}
      </Typography>
    );
  }
  return (
    <>
      <LinkRows>
        {unread.slice(0, SHOWN_CHATS).map(({ id, kind, title, tutorName, unreadCount }) => (
          <LinkRow
            key={id}
            href={`${routes.chats}/${id}`}
            title={title}
            description={kind === ChatKind.Group && tutorName !== null && t("unread.tutor", { name: tutorName })}
          >
            <Badge>
              <span aria-hidden>{unreadCount}</span>
              <span className="sr-only">{t("list.unread", { count: unreadCount })}</span>
            </Badge>
          </LinkRow>
        ))}
      </LinkRows>
      {unread.length > SHOWN_CHATS && (
        <Typography variant="text-sm" color="muted">
          {t("unread.more", { count: unread.length - SHOWN_CHATS })}
        </Typography>
      )}
    </>
  );
}

UnreadChats.Skeleton = LinkRows.Skeleton;
