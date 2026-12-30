import { Temporal } from "temporal-polyfill";

export const toZonedDay = (moment: Date, timeZone: string): string =>
  Temporal.Instant.fromEpochMilliseconds(moment.getTime()).toZonedDateTimeISO(timeZone).toPlainDate().toString();

/** The moments from the start of the first day up to the start of the day after the last one. */
export function toZonedRange({ from, to }: { from: string; to: string }, timeZone: string): { start: Date; end: Date } {
  const startOf = (date: Temporal.PlainDate) => new Date(date.toZonedDateTime(timeZone).epochMilliseconds);
  return { start: startOf(Temporal.PlainDate.from(from)), end: startOf(Temporal.PlainDate.from(to).add({ days: 1 })) };
}
