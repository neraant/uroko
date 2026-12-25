"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { LessonPeriod, type LessonPeriodType } from "@workspace/contract/lesson/lesson.schema";
import { ScheduleIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/design-system/components/ui/tabs";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { Suspense, use } from "react";
import { browser } from "react-dom";
import { LessonStatusBadge } from "@/module/lesson/components/lesson-status-badge";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const SKELETON_ROWS = 3;

type LessonListProps = {
  studentId?: string;
};

export function LessonList({ studentId }: LessonListProps) {
  const t = useTranslations("lesson.list");

  return (
    <Tabs defaultValue={LessonPeriod.Upcoming}>
      <TabsList>
        {Object.values(LessonPeriod).map((period) => (
          <TabsTrigger key={period} value={period}>
            {t(period)}
          </TabsTrigger>
        ))}
      </TabsList>
      {Object.values(LessonPeriod).map((period) => (
        <TabsContent key={period} value={period}>
          <Suspense fallback={<PeriodLessonsSkeleton />}>
            <PeriodLessons period={period} studentId={studentId} />
          </Suspense>
        </TabsContent>
      ))}
    </Tabs>
  );
}

function PeriodLessons({ period, studentId }: LessonListProps & { period: LessonPeriodType }) {
  use(browser());
  const t = useTranslations("lesson");
  const format = useFormatter();
  const toErrorMessage = useErrorMessage();
  const list = useSuspenseInfiniteQuery(
    orpc.lesson.list.infiniteOptions({
      input: (cursor: string | undefined) => ({ period, studentId, cursor }),
      initialPageParam: undefined,
      getNextPageParam: ({ nextCursor }) => nextCursor,
    }),
  );
  const lessons = list.data.pages.flatMap((page) => page.items);

  if (lessons.length === 0) {
    return <EmptyState illustration={<ScheduleIllustration />} title={t(`list.empty.${period}`)} />;
  }

  return (
    <Column>
      <Column as="ul" gap="sm">
        {lessons.map((lesson) => (
          <Card key={lesson.id} as="li" className="relative focus-within:border-ring hover:bg-muted">
            <Row justify="between">
              <Column gap="xs" minWidth="0">
                <Card.Title as="h3" className="break-words">
                  <Link
                    href={`${routes.lessons}/${lesson.id}`}
                    className="rounded-sm focus-ring after:absolute after:inset-0"
                  >
                    {lesson.title}
                  </Link>
                </Card.Title>
                <Card.Description>
                  {format.dateTimeRange(lesson.startsAt, lesson.endsAt, "dateTime")}
                  {" · "}
                  {t(`create.formats.${lesson.format}`)}
                </Card.Description>
              </Column>
              <LessonStatusBadge status={lesson.status} />
            </Row>
          </Card>
        ))}
      </Column>
      {list.isError && <FormError>{toErrorMessage(list.error)}</FormError>}
      {(list.hasNextPage || list.isError) && (
        <Button
          variant="outline"
          className="self-center"
          disabled={list.isFetching}
          onClick={() => (list.hasNextPage ? list.fetchNextPage() : list.refetch())}
        >
          {list.isError ? t("list.retry") : t("list.loadMore")}
        </Button>
      )}
    </Column>
  );
}

function PeriodLessonsSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Card key={index}>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-5 w-64" />
        </Card>
      ))}
    </Column>
  );
}
