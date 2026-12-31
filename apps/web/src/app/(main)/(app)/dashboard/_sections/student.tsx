"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { Block } from "@/app/(main)/(app)/dashboard/_sections/block";
import { MyBalances } from "@/module/billing/components/my-balances";
import { CallSummary } from "@/module/call/components/call-summary";
import { UnreadChats } from "@/module/chat/components/unread-chats";
import { UnfinishedHomework } from "@/module/homework/components/unfinished-homework";
import { NextLesson } from "@/module/lesson/components/next-lesson";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { routes } from "@/shared/routes.const";

export function StudentSection() {
  const t = useTranslations();

  return (
    <Column gap="xl">
      <Block
        title={t("dashboard.student.nextLesson")}
        link={{ href: routes.calendar, label: t("lesson.upcoming.openCalendar") }}
        fallback={<NextLesson.Skeleton />}
      >
        <NextLesson
          renderCall={(lessonId) => (
            <SectionErrorBoundary>
              <Suspense fallback={<CallSummary.Skeleton />}>
                <CallSummary lessonId={lessonId} />
              </Suspense>
            </SectionErrorBoundary>
          )}
        />
      </Block>
      <Block
        title={t("dashboard.student.homework")}
        link={{ href: routes.homework, label: t("homework.unfinished.openAll") }}
        fallback={<UnfinishedHomework.Skeleton />}
      >
        <UnfinishedHomework />
      </Block>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Block
          title={t("chat.unread.title")}
          link={{ href: routes.chats, label: t("chat.unread.openChats") }}
          fallback={<UnreadChats.Skeleton />}
        >
          <UnreadChats />
        </Block>
        <Block
          title={t("dashboard.student.balance")}
          link={{ href: routes.payments, label: t("billing.debts.openPayments") }}
          fallback={<MyBalances.Skeleton />}
        >
          <MyBalances />
        </Block>
      </div>
    </Column>
  );
}
