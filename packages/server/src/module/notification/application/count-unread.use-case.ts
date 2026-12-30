import type { UnreadCountType } from "@workspace/contract/notification/notification-center.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { NotificationRepositoryType } from "#src/module/notification/application/port/notification.port";
import type { RecipientReader } from "#src/module/notification/application/recipient.reader";

export class CountUnreadUseCase {
  constructor(
    private readonly notifications: NotificationRepositoryType,
    private readonly recipients: RecipientReader,
  ) {}

  async execute({ workspace }: ScopeType): Promise<UnreadCountType> {
    return { count: await this.notifications.countUnread(await this.recipients.read(workspace.userId)) };
  }
}
