import { z } from "zod";
import { UserRole, type UserRoleType } from "#src/auth/auth.schema";
import { NotificationType } from "#src/notification/notification.schema";
import { createPageSchema } from "#src/shared/pagination.schema";

const { LessonReminder, LessonChanged, PaymentReminder, ChatUnread } = NotificationType;
const { HomeworkAssigned, HomeworkDueSoon, HomeworkSubmitted, HomeworkReviewed } = NotificationType;

const emailSwitchSchema = z.enum([
  LessonReminder,
  LessonChanged,
  HomeworkAssigned,
  HomeworkDueSoon,
  HomeworkSubmitted,
  HomeworkReviewed,
  PaymentReminder,
  ChatUnread,
]);
export type EmailSwitchType = z.infer<typeof emailSwitchSchema>;

export const EMAIL_SWITCHES: Record<UserRoleType, readonly EmailSwitchType[]> = {
  [UserRole.Tutor]: [LessonReminder, HomeworkSubmitted, ChatUnread],
  [UserRole.Student]: [
    LessonReminder,
    LessonChanged,
    HomeworkAssigned,
    HomeworkDueSoon,
    HomeworkReviewed,
    PaymentReminder,
    ChatUnread,
  ],
  [UserRole.Admin]: [],
};

export const notificationDtoSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  paragraphs: z.array(z.string()).describe("Lines inside a paragraph are separated by line breaks"),
  path: z.string().describe("The screen of the app that the notification is about"),
  isRead: z.boolean(),
  createdAt: z.date(),
});
export type NotificationDtoType = z.infer<typeof notificationDtoSchema>;

export const notificationPageSchema = createPageSchema(notificationDtoSchema);
export type NotificationPageType = z.infer<typeof notificationPageSchema>;

export const unreadCountSchema = z.object({ count: z.int().min(0) });
export type UnreadCountType = z.infer<typeof unreadCountSchema>;

export const markNotificationReadInputSchema = z.object({ id: z.uuid() });
export type MarkNotificationReadInputType = z.infer<typeof markNotificationReadInputSchema>;

export const markAllNotificationsReadInputSchema = z.object({
  until: z.coerce.date<Date | string>().describe("Creation time of the newest notification on the screen"),
});
export type MarkAllNotificationsReadInputType = z.infer<typeof markAllNotificationsReadInputSchema>;

export const setEmailSwitchInputSchema = z.object({ type: emailSwitchSchema, isEnabled: z.boolean() });
export type SetEmailSwitchInputType = z.infer<typeof setEmailSwitchInputSchema>;

export const emailSwitchesDtoSchema = z.object({ items: z.array(setEmailSwitchInputSchema) });
export type EmailSwitchesDtoType = z.infer<typeof emailSwitchesDtoSchema>;
