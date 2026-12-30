import {
  type NotificationContentType,
  notificationSchema,
  type StoredNotificationType,
} from "@workspace/contract/notification/notification.schema";
import { expect, it } from "vitest";
import { isEmailStillUseful } from "#src/module/notification/domain/email.policy";

const NOW = new Date("2027-01-10T12:00:00Z");
const ID = "3f0c6a52-9a55-4c0e-8a4e-1d2f7f6f0b11";
const PAST = { startsAt: "2027-01-10T11:00:00Z", endsAt: "2027-01-10T12:30:00Z" };
const FUTURE = { startsAt: "2027-01-10T13:00:00Z", endsAt: "2027-01-10T14:00:00Z" };

const lesson = (period: typeof PAST) => ({
  id: ID,
  tutorName: "Anna",
  studentName: "Mia",
  groupName: null,
  topic: null,
  ...period,
});
const homework = { id: ID, title: "Essay", tutorName: "Anna" };
const parse = (stored: StoredNotificationType): NotificationContentType => notificationSchema.parse(stored);

const reminder = (period: typeof PAST) =>
  parse({
    type: "lessonReminder",
    data: { lesson: lesson(period), recipientRole: "student", hoursBefore: 1, isUrokoCall: true },
  });
const created = (period: typeof PAST, isSeries: boolean) =>
  parse({
    type: "lessonChanged",
    data: {
      change: "created",
      lesson: lesson(period),
      series: isSeries ? { intervalWeeks: 1, firstLessons: [period], lastLesson: null } : null,
    },
  });
const moved = (previous: typeof PAST, next: typeof PAST) =>
  parse({
    type: "lessonChanged",
    data: { change: "rescheduled", lesson: lesson(next), previous, isSeries: false, reason: null },
  });
const cancelled = (period: typeof PAST, isSeries: boolean) =>
  parse({ type: "lessonChanged", data: { change: "cancelled", lesson: lesson(period), isSeries, reason: null } });
const answered = (before: typeof PAST, proposed: typeof PAST) =>
  parse({
    type: "rescheduleAnswered",
    data: { answer: "declined", lessonBeforeAnswer: lesson(before), proposed },
  });
const dueSoon = (dueAt: string) => parse({ type: "homeworkDueSoon", data: { homework, dueAt } });

it.each([
  ["a reminder of a coming lesson", reminder(FUTURE)],
  ["a coming lesson", created(FUTURE, false)],
  ["a series whose first lesson has started", created(PAST, true)],
  ["a lesson moved from a time that is still ahead", moved(FUTURE, PAST)],
  ["a lesson moved to a time that is still ahead", moved(PAST, FUTURE)],
  ["a cancelled series whose first lesson has passed", cancelled(PAST, true)],
  ["an answer about a lesson that is still ahead", answered(FUTURE, PAST)],
  ["homework that is not due yet", dueSoon(FUTURE.startsAt)],
  [
    "homework that was due, because it can be submitted late",
    parse({ type: "homeworkAssigned", data: { homework, dueAt: PAST.startsAt } }),
  ],
  ["a failed recording", parse({ type: "recordingChanged", data: { state: "failed", lesson: lesson(PAST) } })],
])("sends a late email about %s", (_name, notification) => {
  expect(isEmailStillUseful(notification, NOW)).toBe(true);
});

it.each([
  ["a reminder of a lesson that has started", reminder(PAST)],
  ["a lesson that has started", created(PAST, false)],
  ["a move between two times that have passed", moved(PAST, PAST)],
  ["a cancelled lesson whose time has passed", cancelled(PAST, false)],
  ["an answer when both times have passed", answered(PAST, PAST)],
  ["homework that was due", dueSoon(PAST.startsAt)],
  [
    "a recording that is already deleted",
    parse({
      type: "recordingChanged",
      data: { state: "expiring", lesson: lesson(PAST), expiresAt: PAST.startsAt },
    }),
  ],
])("does not send a late email about %s", (_name, notification) => {
  expect(isEmailStillUseful(notification, NOW)).toBe(false);
});
