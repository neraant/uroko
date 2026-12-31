"use client";

import { Suspense } from "react";
import { LessonFiles } from "@/module/lesson/components/lesson-files";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";

type MaterialsPanelProps = {
  lessonId: string;
};

export function MaterialsPanel({ lessonId }: MaterialsPanelProps) {
  return (
    <SectionErrorBoundary>
      <Suspense fallback={<LessonFiles.Skeleton />}>
        <LessonFiles lessonId={lessonId} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
