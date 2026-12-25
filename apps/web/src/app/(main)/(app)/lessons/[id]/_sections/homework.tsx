"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { LessonHomework } from "@/module/homework/components/lesson-homework";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { SectionCard } from "@/shared/layout/section-card";

type HomeworkSectionProps = {
  lessonId: string;
};

export function HomeworkSection({ lessonId }: HomeworkSectionProps) {
  const t = useTranslations("homework.lesson");

  return (
    <SectionCard title={t("title")}>
      <SectionErrorBoundary>
        <Suspense fallback={<LessonHomework.Skeleton />}>
          <LessonHomework lessonId={lessonId} />
        </Suspense>
      </SectionErrorBoundary>
    </SectionCard>
  );
}
