import type { TransactionType } from "@workspace/database/client";
import { googleRouter } from "#src/module/google/transport/google.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createGoogleModule() {
  return {
    api: {},
    router: googleRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
