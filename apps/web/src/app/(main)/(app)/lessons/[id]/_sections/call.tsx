"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { CallSummary } from "@/module/call/components/call-summary";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { SectionCard } from "@/shared/layout/section-card";

type CallSectionProps = {
  lessonId: string;
};

export function CallSection({ lessonId }: CallSectionProps) {
  const t = useTranslations("call.lesson");

  return (
    <SectionCard title={t("title")}>
      <SectionErrorBoundary>
        <Suspense fallback={<CallSummary.Skeleton />}>
          <CallSummary lessonId={lessonId} />
        </Suspense>
      </SectionErrorBoundary>
    </SectionCard>
  );
}
