import {
  type NotificationContentType,
  NotificationType,
  notificationSchema,
  type StoredNotificationType,
} from "@workspace/contract/notification/notification.schema";
import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";

const ID = "3f0c6a52-9a55-4c0e-8a4e-1d2f7f6f0b11";
const OTHER_ID = "8b7d1c1e-52a4-4a0d-9c57-6f3f1f0a2c22";

const FIRST_PERIOD = { startsAt: "2027-01-18T15:00:00Z", endsAt: "2027-01-18T16:00:00Z" };
const SECOND_PERIOD = { startsAt: "2027-01-21T22:30:00Z", endsAt: "2027-01-21T23:30:00Z" };
const LAST_PERIOD = { startsAt: "2027-05-27T21:30:00Z", endsAt: "2027-05-27T22:30:00Z" };
const EXPIRES_AT = "2027-04-18T16:05:00Z";

const NAMES = {
  [Locale.En]: {
    tutor: "Anna Smith",
    student: "Oliver Brown",
    group: "English B2",
    topic: "Past Perfect",
    homework: "Essay about my city",
    reason: "I have a doctor's appointment",
    comment: "I have a school concert that day. Can we meet later?",
  },
  [Locale.Ru]: {
    tutor: "Анна Смирнова",
    student: "Олег Белов",
    group: "Английский B2",
    topic: "Past Perfect",
    homework: "Эссе о моём городе",
    reason: "Иду к врачу",
    comment: "В этот день у меня школьный концерт. Можно встретиться позже?",
  },
};

export function createSampleNotifications(locale: LocaleType): NotificationContentType[] {
  const names = NAMES[locale];
  const lesson = {
    id: ID,
    tutorName: names.tutor,
    studentName: names.student,
    groupName: null,
    topic: names.topic,
    ...FIRST_PERIOD,
  };
  const groupLesson = { ...lesson, studentName: null, groupName: names.group };
  const homework = { id: ID, title: names.homework, tutorName: names.tutor };

  const samples: StoredNotificationType[] = [
    {
      type: NotificationType.LessonReminder,
      data: { lesson: groupLesson, recipientRole: "tutor", hoursBefore: 24, isUrokoCall: true },
    },
    {
      type: NotificationType.LessonReminder,
      data: { lesson, recipientRole: "student", hoursBefore: 1, isUrokoCall: true },
    },
    { type: NotificationType.LessonChanged, data: { change: "created", lesson, series: null } },
    {
      type: NotificationType.LessonChanged,
      data: {
        change: "created",
        lesson: groupLesson,
        series: { intervalWeeks: 1, firstLessons: [FIRST_PERIOD, SECOND_PERIOD], lastLesson: LAST_PERIOD },
      },
    },
    {
      type: NotificationType.LessonChanged,
      data: {
        change: "rescheduled",
        lesson: { ...lesson, ...SECOND_PERIOD },
        previous: FIRST_PERIOD,
        isSeries: false,
        reason: names.reason,
      },
    },
    {
      type: NotificationType.LessonChanged,
      data: {
        change: "rescheduled",
        lesson: { ...groupLesson, ...SECOND_PERIOD },
        previous: FIRST_PERIOD,
        isSeries: true,
        reason: null,
      },
    },
    {
      type: NotificationType.LessonChanged,
      data: { change: "cancelled", lesson, isSeries: false, reason: names.reason },
    },
    {
      type: NotificationType.LessonChanged,
      data: { change: "cancelled", lesson: groupLesson, isSeries: true, reason: null },
    },
    {
      type: NotificationType.RescheduleRequested,
      data: { lesson: groupLesson, studentName: names.student, proposed: SECOND_PERIOD, comment: names.comment },
    },
    {
      type: NotificationType.RescheduleAnswered,
      data: { answer: "accepted", lessonBeforeAnswer: lesson, proposed: SECOND_PERIOD },
    },
    {
      type: NotificationType.RescheduleAnswered,
      data: { answer: "declined", lessonBeforeAnswer: lesson, proposed: SECOND_PERIOD },
    },
    { type: NotificationType.HomeworkAssigned, data: { homework, dueAt: SECOND_PERIOD.startsAt } },
    { type: NotificationType.HomeworkDueSoon, data: { homework, dueAt: SECOND_PERIOD.startsAt } },
    {
      type: NotificationType.HomeworkSubmitted,
      data: { homework, workId: OTHER_ID, studentName: names.student, isLate: true },
    },
    { type: NotificationType.HomeworkReviewed, data: { homework, verdict: "accepted", grade: "9/10" } },
    { type: NotificationType.HomeworkReviewed, data: { homework, verdict: "needs_changes", grade: null } },
    {
      type: NotificationType.PaymentReminder,
      data: {
        tutorName: names.tutor,
        debts: [
          { amount: 450_000, currency: "RUB" },
          { amount: 3050, currency: "EUR" },
        ],
      },
    },
    { type: NotificationType.ChatUnread, data: { chats: [{ id: ID, name: names.tutor, unreadCount: 1 }] } },
    {
      type: NotificationType.ChatUnread,
      data: {
        chats: [
          { id: ID, name: names.tutor, unreadCount: 2 },
          { id: OTHER_ID, name: names.group, unreadCount: 3 },
        ],
      },
    },
    {
      type: NotificationType.RecordingChanged,
      data: { state: "ready", lesson, isIncomplete: true, expiresAt: EXPIRES_AT },
    },
    { type: NotificationType.RecordingChanged, data: { state: "failed", lesson } },
    { type: NotificationType.RecordingChanged, data: { state: "expiring", lesson, expiresAt: EXPIRES_AT } },
  ];

  return samples.map((sample) => notificationSchema.parse(sample));
}
