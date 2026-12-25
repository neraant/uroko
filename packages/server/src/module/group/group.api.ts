import type { TransactionType } from "@workspace/database/client";
import { groupRouter } from "#src/module/group/transport/group.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createGroupModule() {
  return {
    api: {},
    router: groupRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
