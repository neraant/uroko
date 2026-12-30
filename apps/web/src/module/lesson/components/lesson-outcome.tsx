"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { type LessonDtoType, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { AttendanceItem } from "@/module/lesson/components/attendance-item";
import { CorrectStatusButton } from "@/module/lesson/components/correct-status-button";
import { SummaryForm } from "@/module/lesson/components/summary-form";
import { orpc } from "@/shared/orpc/orpc.client";

type LessonOutcomeProps = {
  lessonId: string;
};

export function LessonOutcome({ lessonId }: LessonOutcomeProps) {
  use(browser());
  const t = useTranslations("lesson.attendance");
  const { data: lesson } = useSuspenseQuery(orpc.lesson.get.queryOptions({ input: { id: lessonId } }));

  if (lesson.status === LessonStatus.Completed) {
    return lesson.isTutor ? <CompletedLessonEditor lesson={lesson} /> : <CompletedLessonView lesson={lesson} />;
  }
  const isCancelled = lesson.status === LessonStatus.Cancelled;
  return (
    <>
      <Typography variant="text-sm" color="muted">
        {t(isCancelled ? "cancelled" : "empty")}
      </Typography>
      {isCancelled && lesson.isTutor && lesson.endsAt <= new Date() && (
        <CorrectStatusButton lessonId={lessonId} status={LessonStatus.Completed} />
      )}
    </>
  );
}

function CompletedLessonEditor({ lesson }: { lesson: LessonDtoType }) {
  return (
    <Column gap="xl">
      <Column as="ul" gap="lg">
        {lesson.participants.map((participant) => (
          <li key={participant.studentId}>
            <AttendanceItem lessonId={lesson.id} participant={participant} />
          </li>
        ))}
      </Column>
      <SummaryForm lessonId={lesson.id} summary={lesson.summary} />
      <CorrectStatusButton lessonId={lesson.id} status={LessonStatus.Cancelled} />
    </Column>
  );
}

function CompletedLessonView({ lesson }: { lesson: LessonDtoType }) {
  const t = useTranslations("lesson.attendance");
  const isPresent = lesson.participants.every((participant) => participant.isPresent);

  return (
    <>
      <Typography variant="text-sm">{t(isPresent ? "present" : "absent")}</Typography>
      {lesson.summary && (
        <Column gap="xs">
          <Typography as="h3" variant="label">
            {t("summary")}
          </Typography>
          <Typography variant="text-sm" className="break-words whitespace-pre-wrap">
            {lesson.summary}
          </Typography>
        </Column>
      )}
    </>
  );
}

function LessonOutcomeSkeleton() {
  return <Skeleton className="h-20 w-full" aria-hidden />;
}

LessonOutcome.Skeleton = LessonOutcomeSkeleton;
