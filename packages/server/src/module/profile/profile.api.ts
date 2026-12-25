import type { TransactionType } from "@workspace/database/client";
import { profileRouter } from "#src/module/profile/transport/profile.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createProfileModule() {
  return {
    api: {},
    router: profileRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
