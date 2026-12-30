"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { DebtReminder } from "@/module/billing/components/debt-reminder";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const SKELETON_ROWS = 3;

export function DebtList() {
  use(browser());
  const t = useTranslations("billing.debts");
  const { money } = useBillingFormat();
  const {
    data: { debts, totals },
  } = useSuspenseQuery(orpc.billing.listDebts.queryOptions());

  if (debts.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("empty")}
      </Typography>
    );
  }
  return (
    <Column gap="lg">
      <div>
        <Typography variant="text-sm" color="muted">
          {t("total")}
        </Typography>
        {totals.map(({ amount, currency }) => (
          <Typography key={currency} variant="heading-md" as="p" color="destructive">
            {money(amount, currency)}
          </Typography>
        ))}
      </div>
      <Column as="ul" gap="none" className="divide-y divide-border">
        {debts.map((debt) => (
          <li key={debt.studentId} className="py-3 first:pt-0 last:pb-0">
            <Row justify="between">
              <Column gap="xs" minWidth="0">
                <Typography variant="label" as="h3" className="break-words">
                  <Link
                    href={`${routes.students}/${debt.studentId}/payments`}
                    className="rounded-sm underline focus-ring"
                  >
                    {debt.studentName}
                  </Link>
                </Typography>
                <Typography variant="text-sm">{money(debt.amount, debt.currency)}</Typography>
              </Column>
              <DebtReminder debt={debt} />
            </Row>
          </li>
        ))}
      </Column>
    </Column>
  );
}

function DebtListSkeleton() {
  return (
    <Column gap="lg" aria-hidden>
      <Skeleton className="h-8 w-40" />
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </Column>
  );
}

DebtList.Skeleton = DebtListSkeleton;
