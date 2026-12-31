"use client";

import { Suspense } from "react";
import { CallBoards } from "@/module/board/components/call-boards";
import type { PendingImageType } from "@/module/board/utils/use-pending-image";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";

type BoardPanelProps = {
  lessonId: string;
  pendingImage?: PendingImageType;
};

export function BoardPanel({ lessonId, pendingImage }: BoardPanelProps) {
  return (
    <SectionErrorBoundary>
      <Suspense fallback={<CallBoards.Skeleton />}>
        <CallBoards lessonId={lessonId} pendingImage={pendingImage} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
