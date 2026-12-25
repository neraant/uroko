import type { TransactionType } from "@workspace/database/client";
import type { NewNotificationType } from "#src/module/notification/application/port/notify.port";
import { notificationRouter } from "#src/module/notification/transport/notification.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export type NotificationApiType = {
  notify: (tx: TransactionType, notification: NewNotificationType) => Promise<void>;
};

export function createNotificationModule() {
  const api: NotificationApiType = { notify: () => Promise.resolve() };

  return {
    api,
    router: notificationRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
