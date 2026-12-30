import { Temporal } from "temporal-polyfill";

export const toZonedDay = (moment: Date, timeZone: string): string =>
  Temporal.Instant.fromEpochMilliseconds(moment.getTime()).toZonedDateTimeISO(timeZone).toPlainDate().toString();

export function toZonedRange(
  { from, to }: { from: string; to: string },
  timeZone: string,
): { start: Date; endExclusive: Date } {
  const startOf = (date: Temporal.PlainDate) => new Date(date.toZonedDateTime(timeZone).epochMilliseconds);
  return {
    start: startOf(Temporal.PlainDate.from(from)),
    endExclusive: startOf(Temporal.PlainDate.from(to).add({ days: 1 })),
  };
}
