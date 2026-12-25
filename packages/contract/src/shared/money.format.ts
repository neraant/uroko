import { type CurrencyType, MINOR_UNIT_DIGITS } from "#src/shared/currency.schema";
import type { LocaleType } from "#src/shared/locale.schema";

export function formatMoney(minorUnits: number, currency: CurrencyType, locale: LocaleType): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: MINOR_UNIT_DIGITS,
    maximumFractionDigits: MINOR_UNIT_DIGITS,
    trailingZeroDisplay: "stripIfInteger",
  }).format(minorUnits / 10 ** MINOR_UNIT_DIGITS);
}
