"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/design-system/components/ui/tabs";
import { useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { ChatMaterials } from "@/module/chat/components/chat-materials";
import { ChatMessages } from "@/module/chat/components/chat-messages";

const TAB = { Messages: "messages", Materials: "materials" } as const;

type ChatRoomProps = {
  chatId: string;
};

export function ChatRoom({ chatId }: ChatRoomProps) {
  const t = useTranslations("chat.room");
  const [tab, setTab] = useState<string>(TAB.Messages);

  return (
    <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1">
      <TabsList>
        <TabsTrigger value={TAB.Messages}>{t("messages")}</TabsTrigger>
        <TabsTrigger value={TAB.Materials}>{t("materials")}</TabsTrigger>
      </TabsList>
      <TabsContent value={TAB.Messages} keepMounted className="flex min-h-0 flex-1 flex-col">
        <Suspense fallback={<ChatMessages.Skeleton />}>
          <ChatMessages chatId={chatId} isActive={tab === TAB.Messages} />
        </Suspense>
      </TabsContent>
      <TabsContent value={TAB.Materials} className="min-h-0 flex-1 overflow-y-auto">
        <Suspense fallback={<ChatMaterials.Skeleton />}>
          <ChatMaterials chatId={chatId} />
        </Suspense>
      </TabsContent>
    </Tabs>
  );
}
