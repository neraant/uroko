import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type { NotificationRepositoryType } from "#src/module/notification/application/port/notification.port";
import type { SendReminderType, UnreadPortType } from "#src/module/notification/application/port/reminder.port";
import {
  shift,
  shiftRange,
  UNREAD_DELAY_MS,
  UNREAD_LOOKBACK_MS,
} from "#src/module/notification/domain/reminder.policy";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { SweepStepType } from "#src/shared/outbox/outbox.port";

type UnreadReminderDepsType = {
  unread: UnreadPortType;
  notifications: Pick<NotificationRepositoryType, "listLastCreatedOfUsers">;
  send: SendReminderType;
  logger: Pick<LoggerType, "error">;
};

export class UnreadReminder implements SweepStepType {
  readonly name = "remind-about-unread-messages";

  constructor(private readonly deps: UnreadReminderDepsType) {}

  async run(now: Date): Promise<void> {
    const { unread, logger } = this.deps;
    const until = shift(now, -UNREAD_DELAY_MS);
    const messages = await this.listSentAfterLastReminder({ after: shift(until, -UNREAD_LOOKBACK_MS), until });
    const remindedIds = new Set<string>();

    for (const { id, userId } of await unread.keepVisible(messages)) {
      if (remindedIds.has(userId)) {
        continue;
      }
      remindedIds.add(userId);
      try {
        await this.remind(userId, id);
      } catch (err) {
        logger.error({ err, userId }, "unread messages not reported");
      }
    }
  }

  async nextDue(after: Date, until: Date): Promise<Date | null> {
    const [oldest] = await this.listSentAfterLastReminder(shiftRange({ after, until }, -UNREAD_DELAY_MS));
    return oldest ? shift(oldest.createdAt, UNREAD_DELAY_MS) : null;
  }

  private async listSentAfterLastReminder(range: { after: Date; until: Date }) {
    const { unread, notifications } = this.deps;
    const messages = await unread.listUncheckedMessages(range);
    const reported = await notifications.listLastCreatedOfUsers(NotificationType.ChatUnread, [
      ...new Set(messages.map(({ userId }) => userId)),
    ]);
    return messages.filter(({ userId, createdAt }) => createdAt > (reported.get(userId) ?? range.after));
  }

  private async remind(userId: string, oldestMessageId: string): Promise<void> {
    const { unread, send } = this.deps;
    const [firstChat, ...otherChats] = await unread.listChats(userId);
    if (!firstChat) {
      return;
    }
    await send({
      type: NotificationType.ChatUnread,
      data: { chats: [firstChat, ...otherChats] },
      userId,
      studentId: null,
      uniqueKey: `chat-unread:${oldestMessageId}`,
    });
  }
}
