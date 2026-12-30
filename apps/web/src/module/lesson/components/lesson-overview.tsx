"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { LessonAccess, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Row } from "@workspace/design-system/components/layout/row";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { type PropsWithChildren, use } from "react";
import { browser } from "react-dom";
import { CancelLessonDialog } from "@/module/lesson/components/cancel-lesson-dialog";
import { LessonStatusBadge } from "@/module/lesson/components/lesson-status-badge";
import { MoveLessonDialog } from "@/module/lesson/components/move-lesson-dialog";
import { formatMoney } from "@workspace/contract/shared/money.format";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type LessonOverviewProps = PropsWithChildren<{
  id: string;
}>;

export function LessonOverview({ id, children }: LessonOverviewProps) {
  use(browser());
  const t = useTranslations("lesson");
  const format = useFormatter();
  const locale = useLocale();
  const { data: lesson } = useSuspenseQuery(orpc.lesson.get.queryOptions({ input: { id } }));

  return (
    <PageContainer title={lesson.title} actions={<LessonStatusBadge status={lesson.status} />}>
      <Card>
        <Typography variant="label">{format.dateTimeRange(lesson.startsAt, lesson.endsAt, "dateTime")}</Typography>
        <Typography variant="text-sm" color="muted">
          {t(`create.formats.${lesson.format}`)}
        </Typography>
        {lesson.seriesId !== null && (
          <Typography variant="text-sm" color="muted">
            {t("card.series")}
          </Typography>
        )}
        {lesson.topic && <Typography variant="text-sm">{lesson.topic}</Typography>}
        {lesson.cancelReason && (
          <Typography variant="text-sm" className="break-words">
            {t("card.cancelReason", { reason: lesson.cancelReason })}
          </Typography>
        )}
        <Column as="ul" gap="xs" aria-label={t("card.participants")}>
          {lesson.participants.map(({ studentId, name, price, currency }) => (
            <Row key={studentId} as="li" justify="between">
              {lesson.isTutor ? (
                <Link href={`${routes.students}/${studentId}`} className="rounded-sm text-sm underline focus-ring">
                  {name}
                </Link>
              ) : (
                <Typography variant="text-sm">{t("card.price")}</Typography>
              )}
              <Typography variant="text-sm">{formatMoney(price, currency, locale)}</Typography>
            </Row>
          ))}
        </Column>
        {lesson.isTutor && lesson.status === LessonStatus.Scheduled && (
          <Row gap="sm">
            {lesson.startsAt > new Date() && (
              <Link href={`${routes.lessons}/${id}/edit`} className={buttonVariants({ variant: "outline" })}>
                {t("card.change")}
              </Link>
            )}
            <MoveLessonDialog lesson={lesson} />
            <CancelLessonDialog lesson={lesson} />
          </Row>
        )}
      </Card>
      {lesson.access === LessonAccess.History ? <Banner title={t("card.leftGroup")} /> : children}
    </PageContainer>
  );
}

function LessonOverviewSkeleton() {
  return (
    <Column gap="xl" aria-hidden>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-24 w-full rounded-2xl" />
    </Column>
  );
}

LessonOverview.Skeleton = LessonOverviewSkeleton;
