"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { LessonBoards } from "@/module/board/components/lesson-boards";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { SectionCard } from "@/shared/layout/section-card";

type BoardsSectionProps = {
  lessonId: string;
};

export function BoardsSection({ lessonId }: BoardsSectionProps) {
  const t = useTranslations("board.lesson");

  return (
    <SectionCard title={t("title")}>
      <SectionErrorBoundary>
        <Suspense fallback={<LessonBoards.Skeleton />}>
          <LessonBoards lessonId={lessonId} />
        </Suspense>
      </SectionErrorBoundary>
    </SectionCard>
  );
}
