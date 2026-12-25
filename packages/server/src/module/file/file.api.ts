import type { TransactionType } from "@workspace/database/client";
import { fileRouter } from "#src/module/file/transport/file.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createFileModule() {
  return {
    api: {},
    router: fileRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
