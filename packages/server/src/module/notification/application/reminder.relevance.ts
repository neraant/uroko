import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { type NotificationContentType, NotificationType } from "@workspace/contract/notification/notification.schema";
import type { SavedNotificationType } from "#src/module/notification/application/port/notification.port";
import type {
  DeadlinePortType,
  LessonPortType,
  UnreadPortType,
} from "#src/module/notification/application/port/reminder.port";
import { shift, UNREAD_LOOKBACK_MS } from "#src/module/notification/domain/reminder.policy";

type ReminderRelevanceDepsType = {
  lessons: Pick<LessonPortType, "find">;
  deadlines: Pick<DeadlinePortType, "findUnsubmitted">;
  unread: Pick<UnreadPortType, "listUncheckedMessages" | "keepVisible">;
};

type LessonReminderType = Extract<NotificationContentType, { type: "lessonReminder" }>["data"];
type HomeworkReminderType = Extract<NotificationContentType, { type: "homeworkDueSoon" }>["data"];

export class ReminderRelevance {
  constructor(private readonly deps: ReminderRelevanceDepsType) {}

  async check(notification: SavedNotificationType): Promise<boolean> {
    const { content } = notification;
    if (content.type === NotificationType.LessonReminder) {
      return this.isLessonSame(notification, content.data);
    }
    if (content.type === NotificationType.HomeworkDueSoon) {
      return this.isHomeworkWaiting(notification, content.data);
    }
    return content.type !== NotificationType.ChatUnread || this.isUnread(notification);
  }

  private async isLessonSame(
    { studentId }: SavedNotificationType,
    { lesson: { id, startsAt } }: LessonReminderType,
  ): Promise<boolean> {
    const lesson = await this.deps.lessons.find(id);
    return (
      lesson?.status === LessonStatus.Scheduled &&
      lesson.startsAt.getTime() === startsAt.getTime() &&
      (studentId === null || lesson.participants.some((participant) => participant.studentId === studentId))
    );
  }

  private async isHomeworkWaiting(
    { studentId }: SavedNotificationType,
    { homework, dueAt }: HomeworkReminderType,
  ): Promise<boolean> {
    if (studentId === null) {
      return false;
    }
    const work = await this.deps.deadlines.findUnsubmitted({ homeworkId: homework.id, studentId });
    return work?.dueAt.getTime() === dueAt.getTime();
  }

  private async isUnread({ userId, createdAt }: SavedNotificationType): Promise<boolean> {
    const { unread } = this.deps;
    const messages = await unread.listUncheckedMessages({
      after: shift(createdAt, -UNREAD_LOOKBACK_MS),
      until: createdAt,
    });
    return (await unread.keepVisible(messages.filter((message) => message.userId === userId))).length > 0;
  }
}
