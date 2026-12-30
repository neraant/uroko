import {
  NotificationErrorCode,
  type NotificationErrorCodeType,
} from "@workspace/contract/notification/notification.error-code";
import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type { EmailSwitchType } from "@workspace/contract/notification/notification-center.schema";

export const notificationEn = {
  center: {
    title: "Notifications",
    open: "{count, plural, =0 {Notifications} one {Notifications, # unread} other {Notifications, # unread}}",
    markAllRead: "Mark all as read",
    settings: "Email settings",
    unread: "Unread",
    loadMore: "Show more",
    retry: "Try again",
    empty: {
      title: "All quiet",
      description: "News about lessons, homework and payments will appear here.",
    },
  },
  emails: {
    title: "Emails",
    description: "Choose what Uroko emails you about. Everything stays in your notifications in Uroko.",
    security: "Emails about signing in and security are always sent.",
    none: "Administrators don’t get notifications.",
    types: {
      [NotificationType.LessonReminder]: "Lesson reminders",
      [NotificationType.LessonChanged]: "New, moved and cancelled lessons",
      [NotificationType.HomeworkAssigned]: "New homework",
      [NotificationType.HomeworkDueSoon]: "Homework due soon",
      [NotificationType.HomeworkSubmitted]: "Submitted homework",
      [NotificationType.HomeworkReviewed]: "Reviewed homework",
      [NotificationType.PaymentReminder]: "Payment reminders",
      [NotificationType.ChatUnread]: "Unread messages",
    } satisfies Record<EmailSwitchType, string>,
  },
  errors: {
    [NotificationErrorCode.NotFound]: "This notification is no longer available.",
    [NotificationErrorCode.TypeUnavailable]: "You don’t get notifications of this kind.",
  } satisfies Record<NotificationErrorCodeType, string>,
  devMail: {
    title: "Local mailbox",
    description: "Emails the app would send.",
    empty: "No emails yet",
    addSamples: "Add samples",
    refresh: "Refresh",
    to: "To: {email}",
    list: "Emails",
    html: "Email",
    text: "Plain text",
  },
} as const;
