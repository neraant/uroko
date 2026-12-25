import type { TransactionType } from "@workspace/database/client";
import { dashboardRouter } from "#src/module/dashboard/transport/dashboard.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createDashboardModule() {
  return {
    api: {},
    router: dashboardRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
