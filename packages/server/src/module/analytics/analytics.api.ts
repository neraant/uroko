import type { TransactionType } from "@workspace/database/client";
import { analyticsRouter } from "#src/module/analytics/transport/analytics.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createAnalyticsModule() {
  return {
    api: {},
    router: analyticsRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
