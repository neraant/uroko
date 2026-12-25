const DAY_MS = 86_400_000;
const DAYS_BEFORE = 8;
const DAYS_AFTER = 44;

/** Covers every view that opens on a day of this month, in any time zone, so that moving inside a month loads nothing. */
export function getMonthRange(date: string): { from: Date; to: Date } {
  const monthStart = Date.parse(`${date.slice(0, 7)}-01T00:00:00Z`);
  return { from: new Date(monthStart - DAYS_BEFORE * DAY_MS), to: new Date(monthStart + DAYS_AFTER * DAY_MS) };
}
