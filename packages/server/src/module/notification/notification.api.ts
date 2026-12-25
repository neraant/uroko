import type { TransactionType } from "@workspace/database/client";
import { notificationRouter } from "#src/module/notification/transport/notification.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createNotificationModule() {
  return {
    api: {},
    router: notificationRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
