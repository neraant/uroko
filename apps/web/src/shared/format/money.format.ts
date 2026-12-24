import type { LocaleType } from "@workspace/contract/shared/locale.schema";

export function formatMoney(minorUnits: number, currency: string, locale: LocaleType): string {
  const format = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    trailingZeroDisplay: "stripIfInteger",
  });
  const { maximumFractionDigits = 0 } = format.resolvedOptions();
  return format.format(minorUnits / 10 ** maximumFractionDigits);
}
