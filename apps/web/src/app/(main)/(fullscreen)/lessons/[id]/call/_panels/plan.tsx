"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { LessonPlan } from "@/module/lesson/components/lesson-plan";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { SectionCard } from "@/shared/layout/section-card";

type PlanPanelProps = {
  lessonId: string;
};

export function PlanPanel({ lessonId }: PlanPanelProps) {
  const t = useTranslations("lesson.plan");

  return (
    <SectionCard title={t("title")}>
      <SectionErrorBoundary>
        <Suspense fallback={<LessonPlan.Skeleton />}>
          <LessonPlan lessonId={lessonId} />
        </Suspense>
      </SectionErrorBoundary>
    </SectionCard>
  );
}
