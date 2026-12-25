"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense, use } from "react";
import { BoardPanel } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/board";
import { ChatPanel } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/chat";
import { MaterialsPanel } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/materials";
import { PlanPanel } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/plan";
import { CallScreen } from "@/module/call/components/call-screen";

export default function Page({ params }: PageProps<"/lessons/[id]/call">) {
  const { id } = use(params);
  const t = useTranslations("call.page");

  return (
    <PageContainer title={t("title")}>
      <Suspense fallback={<CallScreen.Skeleton />}>
        <CallScreen lessonId={id}>
          <BoardPanel lessonId={id} />
          <MaterialsPanel lessonId={id} />
          <PlanPanel lessonId={id} />
          <ChatPanel lessonId={id} />
        </CallScreen>
      </Suspense>
    </PageContainer>
  );
}
