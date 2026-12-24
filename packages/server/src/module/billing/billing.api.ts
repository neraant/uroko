import type { TransactionType } from "@workspace/database/client";
import { billingRouter } from "#src/module/billing/transport/billing.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createBillingModule() {
  return {
    api: {},
    router: billingRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
