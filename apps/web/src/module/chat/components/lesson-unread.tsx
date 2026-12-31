"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { use } from "react";
import { browser } from "react-dom";
import { UnreadCount } from "@/module/chat/components/unread-count";
import { useLiveChats } from "@/module/chat/hooks/use-live-chats";
import { lessonChatQuery } from "@/module/chat/utils/chat.query";
import { orpc } from "@/shared/orpc/orpc.client";

export function LessonUnread({ lessonId }: { lessonId: string }) {
  use(browser());
  const { data: lesson } = useSuspenseQuery(lessonChatQuery(lessonId));
  const { data: chats } = useSuspenseQuery(orpc.chat.list.queryOptions());
  useLiveChats();

  return <UnreadCount count={chats.items.find(({ id }) => id === lesson.chatId)?.unreadCount ?? 0} />;
}
