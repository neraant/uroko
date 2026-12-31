"use client";

import { catchError } from "next/error";
import { Suspense } from "react";
import { FileActions } from "@/app/(main)/(fullscreen)/lessons/[id]/call/_panels/file-actions";
import { LessonChat } from "@/module/chat/components/lesson-chat";
import { LessonUnread } from "@/module/chat/components/lesson-unread";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";

type ChatPanelProps = {
  lessonId: string;
  onInsertImage: (fileId: string) => void;
};

const HideOnError = catchError(() => null);

export function ChatPanel({ lessonId, onInsertImage }: ChatPanelProps) {
  return (
    <SectionErrorBoundary>
      <Suspense fallback={<LessonChat.Skeleton />}>
        <LessonChat
          lessonId={lessonId}
          renderFileActions={(file) => <FileActions lessonId={lessonId} file={file} onInsertImage={onInsertImage} />}
        />
      </Suspense>
    </SectionErrorBoundary>
  );
}

export function ChatBadge({ lessonId }: Pick<ChatPanelProps, "lessonId">) {
  return (
    <HideOnError>
      <Suspense fallback={null}>
        <LessonUnread lessonId={lessonId} />
      </Suspense>
    </HideOnError>
  );
}
