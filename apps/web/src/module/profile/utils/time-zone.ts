import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import { timeZoneSchema } from "@workspace/contract/shared/time-zone.schema";

const MONTHS_TO_COMPARE = 12;

type TimeZoneNameType = NonNullable<Intl.DateTimeFormatOptions["timeZoneName"]>;

function getTimeZoneName(timeZone: string, date: Date, timeZoneName: TimeZoneNameType, locale: LocaleType = "en") {
  const parts = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName }).formatToParts(date);
  return parts.find(({ type }) => type === "timeZoneName")?.value ?? "";
}

export function detectTimeZone(): string | undefined {
  return timeZoneSchema.safeParse(new Intl.DateTimeFormat().resolvedOptions().timeZone).data;
}

// Compares clocks, not names: Europe/Kiev and Europe/Kyiv are the same zone, and Berlin and Warsaw never differ.
export function hasSameClock(first: string, second: string): boolean {
  const now = new Date();
  return Array.from(
    { length: MONTHS_TO_COMPARE },
    (_, index) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + index, now.getUTCDate())),
  ).every((date) => getTimeZoneName(first, date, "longOffset") === getTimeZoneName(second, date, "longOffset"));
}

export function toTimeZoneLabel(timeZone: string): string {
  return timeZone.replaceAll("_", " ");
}

export function getTimeZoneOptions(locale: LocaleType, saved: string | null) {
  const now = new Date();
  return [...new Set([...Intl.supportedValuesOf("timeZone"), "UTC", ...(saved ? [saved] : [])])]
    .sort()
    .map((timeZone) => {
      const offset = getTimeZoneName(timeZone, now, "shortOffset");
      const place = getTimeZoneName(timeZone, now, "shortGeneric", locale);
      return { value: timeZone, label: `${toTimeZoneLabel(timeZone)} (${[...new Set([offset, place])].join(", ")})` };
    });
}
