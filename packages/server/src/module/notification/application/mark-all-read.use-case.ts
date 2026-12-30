import type { MarkAllNotificationsReadInputType } from "@workspace/contract/notification/notification-center.schema";
import { isOwnWorkspace } from "@workspace/contract/shared/scope.permission";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { NotificationPublisher } from "#src/module/notification/application/notification.publisher";
import type { NotificationRepositoryType } from "#src/module/notification/application/port/notification.port";
import type { RecipientReader } from "#src/module/notification/application/recipient.reader";

export class MarkAllReadUseCase {
  constructor(
    private readonly notifications: NotificationRepositoryType,
    private readonly recipients: RecipientReader,
    private readonly publisher: NotificationPublisher,
  ) {}

  async execute(scope: ScopeType, { until }: MarkAllNotificationsReadInputType): Promise<void> {
    if (!isOwnWorkspace(scope)) {
      return;
    }
    const { userId } = scope.workspace;
    if (await this.notifications.markAllRead(await this.recipients.read(userId), until)) {
      await this.publisher.publishChange(userId);
    }
  }
}
