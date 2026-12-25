"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import type { PaymentValuesType } from "@workspace/contract/billing/payment.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useTranslations } from "next-intl";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";
import { orpc } from "@/shared/orpc/orpc.client";

type PaymentHistoryProps = {
  studentId: string;
};

export function PaymentHistory({ studentId }: PaymentHistoryProps) {
  const t = useTranslations("billing.history");
  const format = useFormatter();
  const { data: changes } = useSuspenseQuery(
    orpc.billing.listPaymentChanges.queryOptions({ input: { id: studentId } }),
  );

  if (changes.length === 0) {
    return <Typography variant="text-sm">{t("empty")}</Typography>;
  }
  return (
    <Column as="ul" gap="lg">
      {changes.map(({ id, changedAt, isByAdmin, currency, before, after }) => (
        <li key={id}>
          <Typography variant="label" as="h3">
            {t(after ? "corrected" : "deleted")} {isByAdmin && t("byAdmin")}
          </Typography>
          <Typography variant="text-sm" color="muted">
            {format.dateTime(changedAt, "dateTime")}
          </Typography>
          <PaymentValues label={t("before")} values={before} currency={currency} />
          {after && <PaymentValues label={t("after")} values={after} currency={currency} />}
        </li>
      ))}
    </Column>
  );
}

type PaymentValuesProps = {
  label: string;
  values: PaymentValuesType;
  currency: CurrencyType;
};

function PaymentValues({ label, values: { amount, paidOn, method, comment }, currency }: PaymentValuesProps) {
  const t = useTranslations("billing.payment");
  const { money, day } = useBillingFormat();

  return (
    <Typography variant="text-sm" className="break-words">
      {label}: {[money(amount, currency), day(paidOn), t(`methods.${method}`), comment].filter(Boolean).join(" · ")}
    </Typography>
  );
}

function PaymentHistorySkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-5 w-64" />
      <Skeleton className="h-5 w-64" />
    </Column>
  );
}

PaymentHistory.Skeleton = PaymentHistorySkeleton;
