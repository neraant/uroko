"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";
import { LinkRow, LinkRows } from "@/shared/layout/link-rows";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const SHOWN_DEBTS = 5;

export function DebtSummary() {
  use(browser());
  const t = useTranslations("billing.debts");
  const { money } = useBillingFormat();
  const {
    data: { debts },
  } = useSuspenseQuery(orpc.billing.listDebts.queryOptions({ staleTime: 0 }));

  if (debts.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("empty")}
      </Typography>
    );
  }
  return (
    <>
      <LinkRows>
        {debts.slice(0, SHOWN_DEBTS).map(({ studentId, studentName, amount, currency }) => (
          <LinkRow key={studentId} href={`${routes.students}/${studentId}/payments`} title={studentName}>
            <Typography as="span" variant="label" color="destructive">
              {money(amount, currency)}
            </Typography>
          </LinkRow>
        ))}
      </LinkRows>
      {debts.length > SHOWN_DEBTS && (
        <Typography variant="text-sm" color="muted">
          {t("more", { count: debts.length - SHOWN_DEBTS })}
        </Typography>
      )}
    </>
  );
}

DebtSummary.Skeleton = LinkRows.Skeleton;
