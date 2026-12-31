"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { use } from "react";
import { browser } from "react-dom";
import { LessonBoardList } from "@/module/board/components/lesson-board-list";
import { useLessonBoards } from "@/module/board/utils/use-lesson-boards";

type LessonBoardsProps = {
  lessonId: string;
};

export function LessonBoards({ lessonId }: LessonBoardsProps) {
  use(browser());
  const lessonBoards = useLessonBoards(lessonId);

  return <LessonBoardList lessonId={lessonId} {...lessonBoards} />;
}

function LessonBoardsSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-4 w-40" />
    </Column>
  );
}

LessonBoards.Skeleton = LessonBoardsSkeleton;
