import { z } from "zod";
import type {
  EmailSwitchRepositoryType,
  NotificationRepositoryType,
  UserPortType,
} from "#src/module/notification/application/port/notification.port";
import type { RecipientReader } from "#src/module/notification/application/recipient.reader";
import type { ReminderRelevance } from "#src/module/notification/application/reminder.relevance";
import { isEmailStillUseful } from "#src/module/notification/domain/email.policy";
import type { OutboxHandlerType } from "#src/shared/outbox/outbox.port";
import type { EmailPortType } from "#src/shared/service/email/email.port";
import { createNotificationEmail } from "#src/shared/service/email/template/notification.template";

export const NOTIFICATION_EMAIL_KIND = "notification.email";

const jobSchema = z.object({ notificationId: z.uuid() });
export type NotificationEmailJobType = z.infer<typeof jobSchema>;

type SendNotificationEmailDepsType = {
  notifications: Pick<NotificationRepositoryType, "find">;
  switches: Pick<EmailSwitchRepositoryType, "listDisabled">;
  recipients: RecipientReader;
  users: UserPortType;
  relevance: ReminderRelevance;
  email: Pick<EmailPortType, "send">;
  baseUrl: string;
};

export function createNotificationEmailJob(deps: SendNotificationEmailDepsType): OutboxHandlerType {
  const { notifications, switches, recipients, users, relevance, email, baseUrl } = deps;

  return {
    run: async (job) => {
      const { notificationId } = jobSchema.parse(job.data);
      const notification = await notifications.find(notificationId);
      if (!notification || !isEmailStillUseful(notification.content, new Date())) {
        return;
      }
      const { userId, studentId, content } = notification;
      if ((await switches.listDisabled(userId)).includes(content.type)) {
        return;
      }
      if (studentId !== null && !(await recipients.read(userId)).ownStudentIds.includes(studentId)) {
        return;
      }
      if (!(await relevance.check(notification))) {
        return;
      }
      const user = await users.findUser(userId);
      if (!user) {
        return;
      }
      const format = await recipients.readFormat(userId);
      const message = createNotificationEmail({ notification: content, ...format, baseUrl });
      await email.send({ ...message, idempotencyKey: job.id, to: { email: user.email } });
    },
  };
}
