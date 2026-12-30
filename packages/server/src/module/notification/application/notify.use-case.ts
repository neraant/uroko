import { randomUUID } from "node:crypto";
import type { NotificationRepositoryType } from "#src/module/notification/application/port/notification.port";
import type { NewNotificationType } from "#src/module/notification/application/port/notify.port";
import {
  NOTIFICATION_EMAIL_KIND,
  type NotificationEmailJobType,
} from "#src/module/notification/application/send-notification-email.job";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

type NotifyDepsType = {
  notifications: Pick<NotificationRepositoryType, "insertIfNew">;
  outbox: Pick<OutboxPortType, "add">;
  publishLater: (userId: string) => Promise<void>;
};

export class NotifyUseCase {
  constructor(private readonly deps: NotifyDepsType) {}

  async execute(notification: NewNotificationType): Promise<void> {
    const { notifications, outbox, publishLater } = this.deps;
    const id = randomUUID();
    if (!(await notifications.insertIfNew(id, notification))) {
      return;
    }
    const data: NotificationEmailJobType = { notificationId: id };
    await outbox.add({ kind: NOTIFICATION_EMAIL_KIND, data });
    await publishLater(notification.userId);
  }
}
