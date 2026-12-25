import { z } from "zod";
import { currencySchema } from "#src/shared/currency.schema";

export const NotificationType = {
  LessonReminder: "lessonReminder",
  LessonChanged: "lessonChanged",
  RescheduleRequested: "rescheduleRequested",
  RescheduleAnswered: "rescheduleAnswered",
  HomeworkAssigned: "homeworkAssigned",
  HomeworkDueSoon: "homeworkDueSoon",
  HomeworkSubmitted: "homeworkSubmitted",
  HomeworkReviewed: "homeworkReviewed",
  PaymentReminder: "paymentReminder",
  ChatUnread: "chatUnread",
  RecordingChanged: "recordingChanged",
} as const;

const createNonEmptySchema = <TItem extends z.ZodType>(item: TItem) => z.tuple([item], item);

const momentSchema = z.iso.datetime().transform((value) => new Date(value));

const periodSchema = z.object({ startsAt: momentSchema, endsAt: momentSchema });
export type PeriodType = z.infer<typeof periodSchema>;

const lessonSchema = periodSchema.extend({
  id: z.uuid(),
  tutorName: z.string(),
  studentName: z.string().nullable(),
  groupName: z.string().nullable(),
  topic: z.string().nullable(),
});
export type NotificationLessonType = z.infer<typeof lessonSchema>;

const lessonReminderSchema = z.object({
  lesson: lessonSchema,
  recipientRole: z.enum(["tutor", "student"]),
  hoursBefore: z.union([z.literal(24), z.literal(1)]),
  isUrokoCall: z.boolean(),
});

const lessonChangedSchema = z.discriminatedUnion("change", [
  z.object({
    change: z.literal("created"),
    lesson: lessonSchema,
    series: z
      .object({
        intervalWeeks: z.union([z.literal(1), z.literal(2)]),
        firstLessons: createNonEmptySchema(periodSchema),
        lastLesson: periodSchema.nullable(),
      })
      .nullable(),
  }),
  z.object({
    change: z.literal("rescheduled"),
    lesson: lessonSchema,
    previous: periodSchema,
    isSeries: z.boolean(),
    reason: z.string().nullable(),
  }),
  z.object({
    change: z.literal("cancelled"),
    lesson: lessonSchema,
    isSeries: z.boolean(),
    reason: z.string().nullable(),
  }),
]);

const rescheduleRequestedSchema = z.object({
  lesson: lessonSchema,
  studentName: z.string(),
  proposed: periodSchema,
  comment: z.string().nullable(),
});

const rescheduleAnsweredSchema = z.object({
  answer: z.enum(["accepted", "declined"]),
  lessonBeforeAnswer: lessonSchema,
  proposed: periodSchema,
});

const homeworkSchema = z.object({ id: z.uuid(), title: z.string(), tutorName: z.string() });

const recordingChangedSchema = z.discriminatedUnion("state", [
  z.object({
    state: z.literal("ready"),
    lesson: lessonSchema,
    isIncomplete: z.boolean(),
    expiresAt: momentSchema,
  }),
  z.object({ state: z.literal("failed"), lesson: lessonSchema }),
  z.object({ state: z.literal("expiring"), lesson: lessonSchema, expiresAt: momentSchema }),
]);

export const notificationSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal(NotificationType.LessonReminder), data: lessonReminderSchema }),
  z.object({ type: z.literal(NotificationType.LessonChanged), data: lessonChangedSchema }),
  z.object({ type: z.literal(NotificationType.RescheduleRequested), data: rescheduleRequestedSchema }),
  z.object({ type: z.literal(NotificationType.RescheduleAnswered), data: rescheduleAnsweredSchema }),
  z.object({
    type: z.literal(NotificationType.HomeworkAssigned),
    data: z.object({ homework: homeworkSchema, dueAt: momentSchema.nullable() }),
  }),
  z.object({
    type: z.literal(NotificationType.HomeworkDueSoon),
    data: z.object({ homework: homeworkSchema, dueAt: momentSchema }),
  }),
  z.object({
    type: z.literal(NotificationType.HomeworkSubmitted),
    data: z.object({ homework: homeworkSchema, workId: z.uuid(), studentName: z.string(), isLate: z.boolean() }),
  }),
  z.object({
    type: z.literal(NotificationType.HomeworkReviewed),
    data: z.object({
      homework: homeworkSchema,
      verdict: z.enum(["accepted", "needs_changes"]),
      grade: z.string().nullable(),
    }),
  }),
  z.object({
    type: z.literal(NotificationType.PaymentReminder),
    data: z.object({
      tutorName: z.string(),
      debts: createNonEmptySchema(z.object({ amount: z.int().positive(), currency: currencySchema })),
    }),
  }),
  z.object({
    type: z.literal(NotificationType.ChatUnread),
    data: z.object({
      chats: createNonEmptySchema(z.object({ id: z.uuid(), name: z.string(), unreadCount: z.int().positive() })),
    }),
  }),
  z.object({ type: z.literal(NotificationType.RecordingChanged), data: recordingChangedSchema }),
]);
export type NotificationContentType = z.infer<typeof notificationSchema>;
export type StoredNotificationType = z.input<typeof notificationSchema>;
