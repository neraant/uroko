export const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

export const LESSON_REMINDERS = [
  { hoursBefore: 24, skipIfLateByHours: 2 },
  { hoursBefore: 1, skipIfLateByHours: 1 },
] as const;

export const HOMEWORK_REMINDER_MS = 24 * HOUR_MS;
export const UNREAD_DELAY_MS = 30 * MINUTE_MS;
export const UNREAD_LOOKBACK_MS = 24 * HOUR_MS;

const LATE_CHANGE_MS = 5 * MINUTE_MS;

export const shift = (moment: Date, ms: number): Date => new Date(moment.getTime() + ms);

export const shiftRange = ({ after, until }: { after: Date; until: Date }, ms: number) => ({
  after: shift(after, ms),
  until: shift(until, ms),
});

type LessonTimesType = { startsAt: Date; createdAt: Date; lastEditedAt: Date };

export function isLessonReminderNeeded({ startsAt, createdAt, lastEditedAt }: LessonTimesType, hoursBefore: number) {
  const dueAt = shift(startsAt, -hoursBefore * HOUR_MS);
  const wasAnnouncedAfterDue = createdAt > dueAt || lastEditedAt > shift(dueAt, LATE_CHANGE_MS);
  return !wasAnnouncedAfterDue;
}

export function isHomeworkReminderNeeded({ dueAt, givenAt }: { dueAt: Date; givenAt: Date }): boolean {
  return givenAt <= shift(dueAt, -HOMEWORK_REMINDER_MS);
}

export function findEarliest(moments: (Date | null)[]): Date | null {
  const [earliest] = moments.filter((moment) => moment !== null).sort((a, b) => a.getTime() - b.getTime());
  return earliest ?? null;
}
