import { Temporal } from "temporal-polyfill";

const GENERATED_MONTHS = 12;

export type RecurrenceType = {
  startDate: string;
  isoWeekdays: number[];
  intervalWeeks: number;
  endDate: string | null;
  occurrenceCount: number | null;
};

export type OccurrenceTimeType = { startTime: string; timeZone: string };

export function listOccurrenceDates(recurrence: RecurrenceType, until: string): string[] {
  const { isoWeekdays, intervalWeeks, endDate, occurrenceCount } = recurrence;
  const lastDate = endDate !== null && endDate < until ? endDate : until;
  const firstDate = findFirstDate(recurrence);
  const firstMonday = firstDate.subtract({ days: firstDate.dayOfWeek - 1 });
  const weekdays = isoWeekdays.toSorted((a, b) => a - b);
  const dates: string[] = [];

  for (let monday = firstMonday; monday.toString() <= lastDate; monday = monday.add({ weeks: intervalWeeks })) {
    for (const weekday of weekdays) {
      const date = monday.add({ days: weekday - 1 }).toString();
      if (date > lastDate || dates.length === occurrenceCount) return dates;
      if (date >= firstDate.toString()) dates.push(date);
    }
  }
  return dates;
}

export function splitRecurrence(
  recurrence: RecurrenceType,
  date: string,
): { before: RecurrenceType; following: RecurrenceType } {
  const dayBefore = getDayBefore(date);
  const { occurrenceCount } = recurrence;

  return {
    before: { ...recurrence, endDate: dayBefore, occurrenceCount: null },
    following: {
      ...recurrence,
      startDate: date,
      occurrenceCount:
        occurrenceCount === null ? null : occurrenceCount - listOccurrenceDates(recurrence, dayBefore).length,
    },
  };
}

export function toOccurrenceStart({ startTime, timeZone }: OccurrenceTimeType, date: string): Date {
  const start = Temporal.PlainDate.from(date).toZonedDateTime({ timeZone, plainTime: startTime });
  return new Date(start.epochMilliseconds);
}

export const getStartTime = (startsAt: Date, timeZone: string): string =>
  Temporal.Instant.fromEpochMilliseconds(startsAt.getTime())
    .toZonedDateTimeISO(timeZone)
    .toPlainTime()
    .toString({ smallestUnit: "minute" });

export const getToday = (now: Date, timeZone: string): string =>
  Temporal.Instant.fromEpochMilliseconds(now.getTime()).toZonedDateTimeISO(timeZone).toPlainDate().toString();

export const getGenerationHorizon = (now: Date, timeZone: string): string =>
  Temporal.PlainDate.from(getToday(now, timeZone)).add({ months: GENERATED_MONTHS }).toString();

export const getDayBefore = (date: string): string => Temporal.PlainDate.from(date).subtract({ days: 1 }).toString();

export const getDayAfter = (date: string): string => Temporal.PlainDate.from(date).add({ days: 1 }).toString();

function findFirstDate({ startDate, isoWeekdays }: RecurrenceType): Temporal.PlainDate {
  const start = Temporal.PlainDate.from(startDate);
  const daysToFirst = Math.min(...isoWeekdays.map((weekday) => (weekday - start.dayOfWeek + 7) % 7));
  return start.add({ days: daysToFirst });
}
