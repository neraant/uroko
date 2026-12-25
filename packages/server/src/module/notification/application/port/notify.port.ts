import type { NotificationContentType } from "@workspace/contract/notification/notification.schema";

export type NewNotificationType = NotificationContentType & {
  userId: string;
  studentId: string | null;
  uniqueKey: string;
};
