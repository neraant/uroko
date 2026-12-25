"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { use, Suspense } from "react";
import { ChatRoom } from "@/module/chat/components/chat-room";
import { ChatTitle } from "@/module/chat/components/chat-title";

export default function Page({ params }: PageProps<"/chats/[id]">) {
  const { id } = use(params);

  return (
    <Column className="h-[calc(100dvh-6rem)] md:h-[calc(100dvh-3rem)]">
      <Suspense fallback={<ChatTitle.Skeleton />}>
        <ChatTitle chatId={id} />
      </Suspense>
      <Suspense fallback={<ChatRoom.Skeleton />}>
        <ChatRoom chatId={id} />
      </Suspense>
    </Column>
  );
}
