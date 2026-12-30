import { useMutation } from "@tanstack/react-query";
import type { BillingPeriodType } from "@workspace/contract/billing/overview.schema";
import { MINOR_UNIT_DIGITS } from "@workspace/contract/shared/currency.schema";
import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import { useLocale, useTranslations } from "next-intl";
import { createCsv } from "@/shared/format/csv.format";
import { orpc } from "@/shared/orpc/orpc.client";

export function useExportPayments() {
  const t = useTranslations("billing");
  const locale = useLocale();

  return useMutation({
    mutationFn: async (period: BillingPeriodType) => {
      const payments = await orpc.billing.listPeriodPayments.call(period);
      const columns = ["paidOn", "student", "amount", "currency", "method", "comment"] as const;
      const csv = createCsv(
        [
          columns.map((column) => t(`period.columns.${column}`)),
          ...payments.map(({ paidOn, studentName, amount, currency, method, comment }) => [
            paidOn,
            studentName,
            toDecimal(amount, locale),
            currency,
            t(`payment.methods.${method}`),
            comment ?? "",
          ]),
        ],
        locale,
      );
      downloadCsv(csv, `payments-${period.from}-${period.to}.csv`);
    },
  });
}

function toDecimal(minorUnits: number, locale: LocaleType): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: MINOR_UNIT_DIGITS,
    maximumFractionDigits: MINOR_UNIT_DIGITS,
    useGrouping: false,
  }).format(minorUnits / 10 ** MINOR_UNIT_DIGITS);
}

function downloadCsv(csv: string, name: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
