"use client";

import { Suspense } from "react";
import { FileActions } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/file-actions";
import { LessonFiles } from "@/module/lesson/components/lesson-files";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";

type MaterialsPanelProps = {
  lessonId: string;
  onInsertImage: (fileId: string) => void;
};

export function MaterialsPanel({ lessonId, onInsertImage }: MaterialsPanelProps) {
  return (
    <SectionErrorBoundary>
      <Suspense fallback={<LessonFiles.Skeleton />}>
        <LessonFiles
          lessonId={lessonId}
          renderFileActions={(file) => <FileActions lessonId={lessonId} file={file} onInsertImage={onInsertImage} />}
        />
      </Suspense>
    </SectionErrorBoundary>
  );
}
