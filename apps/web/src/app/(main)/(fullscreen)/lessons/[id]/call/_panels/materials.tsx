"use client";

import { Suspense } from "react";
import { renderFileActions } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/file-actions";
import { LessonFiles } from "@/module/lesson/components/lesson-files";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";

type MaterialsPanelProps = {
  lessonId: string;
};

export function MaterialsPanel({ lessonId }: MaterialsPanelProps) {
  return (
    <SectionErrorBoundary>
      <Suspense fallback={<LessonFiles.Skeleton />}>
        <LessonFiles lessonId={lessonId} renderFileActions={renderFileActions(lessonId)} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
