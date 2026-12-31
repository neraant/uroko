"use client";

import { Suspense } from "react";
import { LessonPlan } from "@/module/lesson/components/lesson-plan";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";

type PlanPanelProps = {
  lessonId: string;
};

export function PlanPanel({ lessonId }: PlanPanelProps) {
  return (
    <SectionErrorBoundary>
      <Suspense fallback={<LessonPlan.Skeleton />}>
        <LessonPlan lessonId={lessonId} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
