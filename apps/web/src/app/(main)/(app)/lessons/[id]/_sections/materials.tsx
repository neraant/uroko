"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { LessonMaterials } from "@/module/lesson/components/lesson-materials";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { SectionCard } from "@/shared/layout/section-card";

type MaterialsSectionProps = {
  lessonId: string;
};

export function MaterialsSection({ lessonId }: MaterialsSectionProps) {
  const t = useTranslations("lesson.materials");

  return (
    <SectionCard title={t("title")}>
      <SectionErrorBoundary>
        <Suspense fallback={<LessonMaterials.Skeleton />}>
          <LessonMaterials lessonId={lessonId} />
        </Suspense>
      </SectionErrorBoundary>
    </SectionCard>
  );
}
