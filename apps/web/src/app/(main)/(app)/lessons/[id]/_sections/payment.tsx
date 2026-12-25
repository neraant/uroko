"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { LessonPayments } from "@/module/billing/components/lesson-payments";
import { SectionErrorBoundary } from "@/shared/error/section-error";
import { SectionCard } from "@/shared/layout/section-card";

type PaymentSectionProps = {
  lessonId: string;
};

export function PaymentSection({ lessonId }: PaymentSectionProps) {
  const t = useTranslations("billing.lesson");

  return (
    <SectionErrorBoundary title={t("title")}>
      <SectionCard title={t("title")}>
        <Suspense fallback={<LessonPayments.Skeleton />}>
          <LessonPayments lessonId={lessonId} />
        </Suspense>
      </SectionCard>
    </SectionErrorBoundary>
  );
}
