"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { DebtList } from "@/module/billing/components/debt-list";
import { PeriodTotals } from "@/module/billing/components/period-totals";
import { SectionErrorBoundary } from "@/shared/error/section-error";
import { SectionCard } from "@/shared/layout/section-card";

export function PaymentOverview() {
  const t = useTranslations("billing");

  return (
    <Column gap="xl">
      <SectionErrorBoundary title={t("period.title")}>
        <SectionCard title={t("period.title")}>
          <Suspense fallback={<PeriodTotals.Skeleton />}>
            <PeriodTotals />
          </Suspense>
        </SectionCard>
      </SectionErrorBoundary>
      <SectionErrorBoundary title={t("debts.title")}>
        <SectionCard title={t("debts.title")}>
          <Suspense fallback={<DebtList.Skeleton />}>
            <DebtList />
          </Suspense>
        </SectionCard>
      </SectionErrorBoundary>
    </Column>
  );
}
