"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { LessonOutcome } from "@/module/lesson/components/lesson-outcome";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { SectionCard } from "@/shared/layout/section-card";

type AttendanceSectionProps = {
  lessonId: string;
};

export function AttendanceSection({ lessonId }: AttendanceSectionProps) {
  const t = useTranslations("lesson.attendance");

  return (
    <SectionCard title={t("title")}>
      <SectionErrorBoundary>
        <Suspense fallback={<LessonOutcome.Skeleton />}>
          <LessonOutcome lessonId={lessonId} />
        </Suspense>
      </SectionErrorBoundary>
    </SectionCard>
  );
}
