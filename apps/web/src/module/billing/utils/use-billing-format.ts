import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { useFormatter, useLocale } from "next-intl";
import { formatMoney } from "@workspace/contract/shared/money.format";

export function useBillingFormat() {
  const locale = useLocale();
  const format = useFormatter();

  return {
    money: (amount: number, currency: CurrencyType) => formatMoney(amount, currency, locale),
    day: (date: string) => format.dateTime(new Date(`${date}T00:00:00Z`), "date", { timeZone: "UTC" }),
  };
}
