import type { NotificationPageType } from "@workspace/contract/notification/notification-center.schema";
import type { PaginationInputType } from "@workspace/contract/shared/pagination.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { NotificationRepositoryType } from "#src/module/notification/application/port/notification.port";
import type { RecipientReader } from "#src/module/notification/application/recipient.reader";
import { createNotificationText } from "#src/shared/notification/notification.text";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListNotificationsUseCase {
  constructor(
    private readonly notifications: NotificationRepositoryType,
    private readonly recipients: RecipientReader,
  ) {}

  async execute({ workspace }: ScopeType, { cursor, limit }: PaginationInputType): Promise<NotificationPageType> {
    const after = cursor === undefined ? undefined : decodeCursor(cursor);
    const recipient = await this.recipients.read(workspace.userId);
    const format = await this.recipients.readFormat(workspace.userId);
    const page = toPage(await this.notifications.list(recipient, { after, limit: limit + 1 }), limit);

    return {
      items: page.items.map(({ id, content, readAt, createdAt }) => {
        const { title, paragraphs, action } = createNotificationText(content, format);
        return { id, title, paragraphs, path: action.path, isRead: readAt !== null, createdAt };
      }),
      nextCursor: page.nextCursor,
    };
  }
}
