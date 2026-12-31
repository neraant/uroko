"use client";

import { catchError } from "next/error";
import { Suspense } from "react";
import { renderFileActions } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/file-actions";
import { LessonChat } from "@/module/chat/components/lesson-chat";
import { LessonUnread } from "@/module/chat/components/lesson-unread";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";

type ChatPanelProps = {
  lessonId: string;
};

const HideOnError = catchError(() => null);

export function ChatPanel({ lessonId }: ChatPanelProps) {
  return (
    <SectionErrorBoundary>
      <Suspense fallback={<LessonChat.Skeleton />}>
        <LessonChat lessonId={lessonId} renderFileActions={renderFileActions(lessonId)} />
      </Suspense>
    </SectionErrorBoundary>
  );
}

export function ChatBadge({ lessonId }: ChatPanelProps) {
  return (
    <HideOnError>
      <Suspense fallback={null}>
        <LessonUnread lessonId={lessonId} />
      </Suspense>
    </HideOnError>
  );
}
