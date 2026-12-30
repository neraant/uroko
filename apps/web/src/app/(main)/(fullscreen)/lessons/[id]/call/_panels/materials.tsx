"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { LessonFiles } from "@/module/lesson/components/lesson-files";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { SectionCard } from "@/shared/layout/section-card";

type MaterialsPanelProps = {
  lessonId: string;
};

export function MaterialsPanel({ lessonId }: MaterialsPanelProps) {
  const t = useTranslations("lesson.materials");

  return (
    <SectionCard title={t("title")}>
      <SectionErrorBoundary>
        <Suspense fallback={<LessonFiles.Skeleton />}>
          <LessonFiles lessonId={lessonId} />
        </Suspense>
      </SectionErrorBoundary>
    </SectionCard>
  );
}
