"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { useTranslations } from "next-intl";
import { type ComponentProps, type ReactNode, Suspense } from "react";
import { DebtSummary } from "@/module/billing/components/debt-summary";
import { UnreadChats } from "@/module/chat/components/unread-chats";
import { FirstSteps } from "@/module/dashboard/components/first-steps";
import { ReviewSummary } from "@/module/homework/components/review-summary";
import { NextDaysLessons, TodayLessons } from "@/module/lesson/components/upcoming-lessons";
import { SectionErrorBoundary } from "@/shared/error/section-error";
import { SectionCard } from "@/shared/layout/section-card";
import { routes } from "@/shared/routes.const";

export function TutorSection() {
  const t = useTranslations();
  const calendarLink = { href: routes.calendar, label: t("lesson.upcoming.openCalendar") };

  return (
    <Column gap="xl">
      <SectionErrorBoundary title={t("dashboard.firstSteps.title")}>
        <Suspense fallback={null}>
          <FirstSteps />
        </Suspense>
      </SectionErrorBoundary>
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr] lg:grid-rows-[auto_1fr]">
        <Block title={t("lesson.upcoming.today.title")} link={calendarLink} fallback={<TodayLessons.Skeleton />}>
          <TodayLessons />
        </Block>
        <Column gap="xl" minWidth="0" className="lg:row-span-2">
          <Block
            title={t("homework.review.title")}
            link={{ href: routes.homeworkReview, label: t("homework.review.openQueue") }}
            fallback={<ReviewSummary.Skeleton />}
          >
            <ReviewSummary />
          </Block>
          <Block
            title={t("billing.debts.title")}
            link={{ href: routes.payments, label: t("billing.debts.openPayments") }}
            fallback={<DebtSummary.Skeleton />}
          >
            <DebtSummary />
          </Block>
          <Block
            title={t("chat.unread.title")}
            link={{ href: routes.chats, label: t("chat.unread.openChats") }}
            fallback={<UnreadChats.Skeleton />}
          >
            <UnreadChats />
          </Block>
        </Column>
        <Block title={t("lesson.upcoming.nextDays.title")} fallback={<NextDaysLessons.Skeleton />}>
          <NextDaysLessons />
        </Block>
      </div>
    </Column>
  );
}

type BlockProps = ComponentProps<typeof SectionCard> & { fallback: ReactNode };

function Block({ title, link, fallback, children }: BlockProps) {
  return (
    <SectionErrorBoundary title={title}>
      <SectionCard title={title} link={link}>
        <Suspense fallback={fallback}>{children}</Suspense>
      </SectionCard>
    </SectionErrorBoundary>
  );
}
