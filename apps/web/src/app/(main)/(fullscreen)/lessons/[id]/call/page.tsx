"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { ListChecksIcon, MessageCircleIcon, PaperclipIcon, PresentationIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, use, useState } from "react";
import { BoardPanel } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/board";
import { ChatBadge, ChatPanel } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/chat";
import { MaterialsPanel } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/materials";
import { PlanPanel } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/plan";
import { CallScreen } from "@/module/call/components/call-screen";

export default function Page({ params }: PageProps<"/lessons/[id]/call">) {
  const { id } = use(params);
  const t = useTranslations();
  const [imageId, setImageId] = useState<string>();
  const pendingImage = imageId ? { fileId: imageId, onDone: () => setImageId(undefined) } : undefined;

  return (
    <PageContainer title={t("call.page.title")}>
      <Suspense fallback={<CallScreen.Skeleton />}>
        <CallScreen
          lessonId={id}
          panels={[
            {
              id: "board",
              title: t("board.lesson.title"),
              icon: PresentationIcon,
              content: <BoardPanel lessonId={id} pendingImage={pendingImage} />,
            },
            {
              id: "materials",
              title: t("lesson.materials.title"),
              icon: PaperclipIcon,
              content: <MaterialsPanel lessonId={id} onInsertImage={setImageId} />,
            },
            {
              id: "plan",
              title: t("lesson.plan.title"),
              icon: ListChecksIcon,
              content: <PlanPanel lessonId={id} />,
            },
            {
              id: "chat",
              title: t("chat.lesson.title"),
              icon: MessageCircleIcon,
              content: <ChatPanel lessonId={id} onInsertImage={setImageId} />,
              badge: <ChatBadge lessonId={id} />,
            },
          ]}
        />
      </Suspense>
    </PageContainer>
  );
}
