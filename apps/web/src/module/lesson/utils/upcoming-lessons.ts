import type { CalendarLessonDtoType } from "@workspace/contract/lesson/calendar.schema";
import { LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { Temporal } from "temporal-polyfill";
import { toLocalTime, toMoment } from "@/shared/format/zoned-time.format";

const DAYS_AFTER_TODAY = 7;

type LessonDayType = { date: string; isTomorrow: boolean; lessons: CalendarLessonDtoType[] };

export type UpcomingLessonsType = {
  today: CalendarLessonDtoType[];
  laterDays: LessonDayType[];
  nextCallId: string | null;
};

export function getUpcomingRange(now: Date, timeZone: string): { from: Date; to: Date } {
  const { date } = toLocalTime(now, timeZone);
  return {
    from: toMoment({ date, time: "00:00" }, timeZone),
    to: toMoment({ date: addDays(date, DAYS_AFTER_TODAY + 1), time: "00:00" }, timeZone),
  };
}

export function groupUpcoming(lessons: CalendarLessonDtoType[], now: Date, timeZone: string): UpcomingLessonsType {
  const { date: today } = toLocalTime(now, timeZone);
  const tomorrow = addDays(today, 1);
  const getDate = ({ startsAt }: CalendarLessonDtoType) => toLocalTime(startsAt, timeZone).date;
  const planned = lessons.filter(({ status }) => status !== LessonStatus.Cancelled);
  const later = planned.filter((lesson) => getDate(lesson) > today);
  const nextCall = planned.find(
    ({ status, format, meetUrl, endsAt }) =>
      status === LessonStatus.Scheduled && (format === LessonFormat.Uroko || meetUrl !== null) && endsAt > now,
  );

  return {
    today: planned.filter((lesson) => getDate(lesson) <= today),
    laterDays: [...new Set(later.map(getDate))].map((date) => ({
      date,
      isTomorrow: date === tomorrow,
      lessons: later.filter((lesson) => getDate(lesson) === date),
    })),
    nextCallId: nextCall?.id ?? null,
  };
}

const addDays = (date: string, days: number): string => Temporal.PlainDate.from(date).add({ days }).toString();
