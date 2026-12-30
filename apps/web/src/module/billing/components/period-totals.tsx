"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/design-system/components/ui/table";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { DownloadIcon } from "lucide-react";
import { useTimeZone, useTranslations } from "next-intl";
import { use, useDeferredValue, useState } from "react";
import { browser } from "react-dom";
import { PeriodPicker } from "@/module/billing/components/period-picker";
import { getPresetPeriod, PeriodPreset } from "@/module/billing/utils/billing-period";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";
import { useExportPayments } from "@/module/billing/utils/use-export-payments";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { toLocalTime } from "@/shared/format/zoned-time.format";
import { orpc } from "@/shared/orpc/orpc.client";

export function PeriodTotals() {
  use(browser());
  const t = useTranslations("billing.period");
  const { money } = useBillingFormat();
  const toErrorMessage = useErrorMessage();
  const today = toLocalTime(new Date(), useTimeZone() ?? "UTC").date;
  const [period, setPeriod] = useState(() => getPresetPeriod(PeriodPreset.ThisMonth, today));
  const shownPeriod = useDeferredValue(period);
  const { data: totals } = useSuspenseQuery(orpc.billing.getPeriodTotals.queryOptions({ input: shownPeriod }));
  const exportPayments = useExportPayments();

  return (
    <Column gap="lg">
      <PeriodPicker value={period} today={today} onChange={setPeriod} />
      <div aria-busy={period !== shownPeriod} aria-live="polite">
        {totals.length === 0 ? (
          <Typography variant="text-sm" color="muted">
            {t("empty")}
          </Typography>
        ) : (
          <Table label={t("title")}>
            <TableHeader>
              <TableRow>
                <TableHead>{t("currency")}</TableHead>
                <TableHead>{t("charged")}</TableHead>
                <TableHead>{t("received")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {totals.map(({ currency, charged, received }) => (
                <TableRow key={currency}>
                  <TableCell>{currency}</TableCell>
                  <TableCell>{money(charged, currency)}</TableCell>
                  <TableCell>{money(received, currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      <SubmitButton
        type="button"
        variant="outline"
        className="self-start"
        disabled={totals.every(({ received }) => received === 0)}
        loading={exportPayments.isPending}
        onClick={() => exportPayments.mutate(period)}
      >
        <DownloadIcon aria-hidden />
        {t("export")}
      </SubmitButton>
      {exportPayments.error && <FormError>{toErrorMessage(exportPayments.error)}</FormError>}
    </Column>
  );
}

function PeriodTotalsSkeleton() {
  return (
    <Column gap="lg" aria-hidden>
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-10 w-56" />
    </Column>
  );
}

PeriodTotals.Skeleton = PeriodTotalsSkeleton;
