import type { LocaleType } from "@workspace/design-system/components/layout/labels-provider";

const TIME_PATTERN = /^(\d{1,2})(?:[:. ]?(\d{2}))?\s*(am|pm)?$/;
const MINUTES_IN_DAY = 24 * 60;

function toTimeValue(hours: number, minutes: number): string {
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function parseTime(text: string): string | null {
  const match = TIME_PATTERN.exec(text.trim().toLowerCase().replaceAll(/\s+/g, " "));
  if (!match) return null;

  const period = match[3];
  const hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  if (minutes > 59 || hours > 23 || (period && (hours < 1 || hours > 12))) return null;
  if (!period) return toTimeValue(hours, minutes);

  return toTimeValue((hours % 12) + (period === "pm" ? 12 : 0), minutes);
}

export function formatTime(value: string, locale: LocaleType): string {
  const [hours, minutes] = value.split(":").map(Number);
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(
    Date.UTC(1970, 0, 1, hours, minutes),
  );
}

export function getTimeOptions(stepMinutes: number): string[] {
  return Array.from({ length: Math.ceil(MINUTES_IN_DAY / stepMinutes) }, (_, index) => {
    const minutes = index * stepMinutes;
    return toTimeValue(Math.floor(minutes / 60), minutes % 60);
  });
}
