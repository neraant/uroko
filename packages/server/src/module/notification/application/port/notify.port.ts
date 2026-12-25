import type { NotificationContentType } from "@workspace/contract/notification/notification.schema";

export type NewNotificationType = NotificationContentType & {
  userId: string;
  /** The student's card it is about. Required for a student, `null` for a tutor. */
  studentId: string | null;
  /** A second notification of the user with the same key is ignored, so put the time or version into it. */
  uniqueKey: string;
};
