import type { DbClientType, TransactionType } from "@workspace/database/client";
import type { NewNotificationType } from "#src/module/notification/application/port/notify.port";
import { NotificationTimeDrizzleRepository } from "#src/module/notification/infrastructure/notification-time.drizzle.repository";
import { notificationRouter } from "#src/module/notification/transport/notification.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export type NotificationApiType = {
  notify: (tx: TransactionType, notification: NewNotificationType) => Promise<void>;
};

export type NotificationHistoryApiType = {
  bindTo: (client: DbClientType) => Pick<NotificationTimeDrizzleRepository, "listLastCreated">;
};

export function createNotificationModule() {
  const api: NotificationApiType & NotificationHistoryApiType = {
    notify: () => Promise.resolve(),
    bindTo: (client) => new NotificationTimeDrizzleRepository(client),
  };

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
