import type { MarkNotificationReadInputType } from "@workspace/contract/notification/notification-center.schema";
import { isOwnWorkspace } from "@workspace/contract/shared/scope.permission";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { NotificationPublisher } from "#src/module/notification/application/notification.publisher";
import type { NotificationRepositoryType } from "#src/module/notification/application/port/notification.port";
import type { RecipientReader } from "#src/module/notification/application/recipient.reader";
import { NotificationErrors } from "#src/module/notification/domain/notification.error";

export class MarkReadUseCase {
  constructor(
    private readonly notifications: NotificationRepositoryType,
    private readonly recipients: RecipientReader,
    private readonly publisher: NotificationPublisher,
  ) {}

  async execute(scope: ScopeType, { id }: MarkNotificationReadInputType): Promise<void> {
    if (!isOwnWorkspace(scope)) {
      return;
    }
    const { userId } = scope.workspace;
    const result = await this.notifications.markRead(await this.recipients.read(userId), id);
    if (result === "missing") {
      throw NotificationErrors.notFound();
    }
    if (result === "marked") {
      await this.publisher.publishChange(userId);
    }
  }
}
