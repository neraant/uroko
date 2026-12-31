"use client";

import { Suspense } from "react";
import { CallBoards } from "@/module/board/components/call-boards";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";

type BoardPanelProps = {
  lessonId: string;
};

export function BoardPanel({ lessonId }: BoardPanelProps) {
  return (
    <SectionErrorBoundary>
      <Suspense fallback={<CallBoards.Skeleton />}>
        <CallBoards lessonId={lessonId} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
