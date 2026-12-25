import type { LocaleType } from "@workspace/design-system/components/layout/labels-provider";

const FRACTION_DIGITS = 2;
const MINOR_UNITS = 10 ** FRACTION_DIGITS;
const MONEY_PATTERN = /^(\d+|\d{1,3}(?:\s\d{3})+)(?:[.,](\d{1,2})?)?$/;

export function parseMoney(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;

  const match = MONEY_PATTERN.exec(trimmed);
  if (!match) return Number.NaN;

  const [, whole = "", fraction = ""] = match;
  return Number(whole.replaceAll(/\s/g, "")) * MINOR_UNITS + Number(fraction.padEnd(FRACTION_DIGITS, "0"));
}

export function formatMoneyInput(minorUnits: number, locale: LocaleType): string {
  return new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumFractionDigits: FRACTION_DIGITS,
    maximumFractionDigits: FRACTION_DIGITS,
    trailingZeroDisplay: "stripIfInteger",
  }).format(minorUnits / MINOR_UNITS);
}
