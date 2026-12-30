import { type NotificationContentType, NotificationType } from "@workspace/contract/notification/notification.schema";

type LessonChangeType = Extract<NotificationContentType, { type: "lessonChanged" }>["data"];
type IsAheadType = (...moments: Date[]) => boolean;

export function isEmailStillUseful(notification: NotificationContentType, now: Date): boolean {
  const isAhead: IsAheadType = (...moments) => moments.some((moment) => moment > now);

  switch (notification.type) {
    case NotificationType.LessonReminder:
    case NotificationType.RescheduleRequested:
      return isAhead(notification.data.lesson.startsAt);
    case NotificationType.LessonChanged:
      return isLessonChangeAhead(notification.data, isAhead);
    case NotificationType.RescheduleAnswered:
      return isAhead(notification.data.lessonBeforeAnswer.startsAt, notification.data.proposed.startsAt);
    case NotificationType.HomeworkDueSoon:
      return isAhead(notification.data.dueAt);
    case NotificationType.RecordingChanged:
      return notification.data.state === "failed" || isAhead(notification.data.expiresAt);
    case NotificationType.HomeworkAssigned:
    case NotificationType.HomeworkSubmitted:
    case NotificationType.HomeworkReviewed:
    case NotificationType.PaymentReminder:
    case NotificationType.ChatUnread:
      return true;
  }
}

function isLessonChangeAhead(data: LessonChangeType, isAhead: IsAheadType): boolean {
  switch (data.change) {
    case "created":
      return data.series !== null || isAhead(data.lesson.startsAt);
    case "rescheduled":
      return data.isSeries || isAhead(data.lesson.startsAt, data.previous.startsAt);
    case "cancelled":
      return data.isSeries || isAhead(data.lesson.startsAt);
  }
}
