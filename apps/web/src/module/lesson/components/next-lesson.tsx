"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { type ReactNode, use } from "react";
import { browser } from "react-dom";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type NextLessonProps = {
  renderCall: (lessonId: string) => ReactNode;
};

export function NextLesson({ renderCall }: NextLessonProps) {
  use(browser());
  const t = useTranslations("lesson");
  const format = useFormatter();
  const {
    data: { lesson },
  } = useSuspenseQuery(orpc.lesson.next.queryOptions({ staleTime: 0 }));

  if (!lesson) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("next.empty")}
      </Typography>
    );
  }
  const { id, groupName, tutorName, topic, startsAt, endsAt } = lesson;
  return (
    <>
      <Column gap="xs">
        <Typography as="h3" variant="label" className="break-words">
          <Link href={`${routes.lessons}/${id}`} className="rounded-sm underline-offset-4 focus-ring hover:underline">
            {groupName ?? tutorName}
          </Link>
        </Typography>
        {groupName !== null && (
          <Typography variant="text-sm" color="muted" className="break-words">
            {t("next.tutor", { name: tutorName })}
          </Typography>
        )}
        <Typography variant="text-sm" color="muted">
          {format.dateTimeRange(startsAt, endsAt, "dateTime")}
          {" · "}
          {t(`create.formats.${lesson.format}`)}
        </Typography>
        {topic && (
          <Typography variant="text-sm" className="break-words">
            {topic}
          </Typography>
        )}
      </Column>
      {renderCall(id)}
    </>
  );
}

function NextLessonSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-5 w-64 max-w-full" />
      <Skeleton className="h-10 w-full" />
    </Column>
  );
}

NextLesson.Skeleton = NextLessonSkeleton;
