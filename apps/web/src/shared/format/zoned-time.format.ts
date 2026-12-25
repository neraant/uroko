import { Temporal } from "temporal-polyfill";

type LocalTimeType = { date: string; time: string };

export function toMoment({ date, time }: LocalTimeType, timeZone: string): Date {
  const zoned = Temporal.PlainDate.from(date).toZonedDateTime({ timeZone, plainTime: time });
  return new Date(zoned.epochMilliseconds);
}

export function toLocalTime(moment: Date, timeZone: string): LocalTimeType {
  const zoned = Temporal.Instant.fromEpochMilliseconds(moment.getTime()).toZonedDateTimeISO(timeZone);
  return {
    date: zoned.toPlainDate().toString(),
    time: zoned.toPlainTime().toString({ smallestUnit: "minute" }),
  };
}
