"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { ChatList } from "@/module/chat/components/chat-list";

export default function Page() {
  const t = useTranslations("chat.list");

  return (
    <PageContainer title={t("title")}>
      <Suspense fallback={<ChatList.Skeleton />}>
        <ChatList />
      </Suspense>
    </PageContainer>
  );
}
