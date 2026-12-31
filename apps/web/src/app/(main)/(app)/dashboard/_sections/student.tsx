"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { useTranslations } from "next-intl";
import { type PropsWithChildren, type ReactNode, Suspense } from "react";
import { MyBalances } from "@/module/billing/components/my-balances";
import { CallSummary } from "@/module/call/components/call-summary";
import { UnreadChats } from "@/module/chat/components/unread-chats";
import { UnfinishedHomework } from "@/module/homework/components/unfinished-homework";
import { NextLesson } from "@/module/lesson/components/next-lesson";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { SectionCard } from "@/shared/layout/section-card";

export function StudentSection() {
  const t = useTranslations("dashboard.student");

  return (
    <Column gap="xl">
      <Block title={t("nextLesson")} fallback={<NextLesson.Skeleton />}>
        <NextLesson
          renderCall={(lessonId) => (
            <LoadedPart fallback={<CallSummary.Skeleton />}>
              <CallSummary lessonId={lessonId} />
            </LoadedPart>
          )}
        />
      </Block>
      <Block title={t("homework")} fallback={<UnfinishedHomework.Skeleton />}>
        <UnfinishedHomework />
      </Block>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Block title={t("messages")} fallback={<UnreadChats.Skeleton />}>
          <UnreadChats />
        </Block>
        <Block title={t("balance")} fallback={<MyBalances.Skeleton />}>
          <MyBalances />
        </Block>
      </div>
    </Column>
  );
}

type LoadedPartProps = PropsWithChildren<{
  fallback: ReactNode;
}>;

function Block({ title, ...part }: LoadedPartProps & { title: string }) {
  return (
    <SectionCard title={title}>
      <LoadedPart {...part} />
    </SectionCard>
  );
}

function LoadedPart({ fallback, children }: LoadedPartProps) {
  return (
    <SectionErrorBoundary>
      <Suspense fallback={fallback}>{children}</Suspense>
    </SectionErrorBoundary>
  );
}
