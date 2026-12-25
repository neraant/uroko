"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { ChargeStateBadge } from "@/module/billing/components/charge-state-badge";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";
import { orpc } from "@/shared/orpc/orpc.client";

type LessonPaymentsProps = {
  lessonId: string;
};

export function LessonPayments({ lessonId }: LessonPaymentsProps) {
  use(browser());
  const t = useTranslations("billing");
  const { money } = useBillingFormat();
  const { data: payments } = useSuspenseQuery(
    orpc.billing.listLessonPayments.queryOptions({ input: { id: lessonId } }),
  );

  if (payments.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("lesson.empty")}
      </Typography>
    );
  }
  return (
    <Column as="ul" gap="sm">
      {payments.map(({ studentId, studentName, due, covered, state, currency }) => (
        <Row as="li" key={studentId} justify="between">
          <Typography variant="text-sm" as="span" className="min-w-0 break-words">
            {studentName}
          </Typography>
          <Row gap="sm">
            <Typography variant="text-sm" as="span">
              {state === "partly_paid"
                ? t("account.covered", { covered: money(covered, currency), due: money(due, currency) })
                : money(due, currency)}
            </Typography>
            <ChargeStateBadge state={state} />
          </Row>
        </Row>
      ))}
    </Column>
  );
}

function LessonPaymentsSkeleton() {
  return <Skeleton className="h-6 w-full" aria-hidden />;
}

LessonPayments.Skeleton = LessonPaymentsSkeleton;
