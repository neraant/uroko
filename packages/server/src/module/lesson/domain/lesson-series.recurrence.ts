import { Temporal } from "temporal-polyfill";

const GENERATED_MONTHS = 12;

export type RecurrenceType = {
  startDate: string;
  isoWeekdays: number[];
  intervalWeeks: number;
  endDate: string | null;
  occurrenceCount: number | null;
};

export type OccurrenceTemplateType = { startTime: string; timeZone: string; durationMinutes: number };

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
  const dayBefore = Temporal.PlainDate.from(date).subtract({ days: 1 }).toString();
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

export function toOccurrenceTime(
  { startTime, timeZone, durationMinutes }: OccurrenceTemplateType,
  date: string,
): { startsAt: Date; endsAt: Date } {
  const start = Temporal.PlainDate.from(date).toZonedDateTime({ timeZone, plainTime: startTime });
  return {
    startsAt: new Date(start.epochMilliseconds),
    endsAt: new Date(start.add({ minutes: durationMinutes }).epochMilliseconds),
  };
}

export function getGenerationHorizon(now: Date, timeZone: string): string {
  return Temporal.Instant.fromEpochMilliseconds(now.getTime())
    .toZonedDateTimeISO(timeZone)
    .toPlainDate()
    .add({ months: GENERATED_MONTHS })
    .toString();
}

function findFirstDate({ startDate, isoWeekdays }: RecurrenceType): Temporal.PlainDate {
  const start = Temporal.PlainDate.from(startDate);
  const daysToFirst = Math.min(...isoWeekdays.map((weekday) => (weekday - start.dayOfWeek + 7) % 7));
  return start.add({ days: daysToFirst });
}
