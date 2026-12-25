import type { LocaleType } from "@workspace/contract/shared/locale.schema";

const UNITS = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte"] as const;

export function formatBytes(bytes: number, locale: LocaleType): string {
  let value = bytes;
  let power = 0;
  while (Math.round(value * 10) >= 10_000 && power < UNITS.length - 1) {
    value /= 1000;
    power += 1;
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: UNITS[power],
    unitDisplay: power === 0 ? "long" : "short",
    maximumFractionDigits: 1,
  }).format(value);
}
