import type { TransactionType } from "@workspace/database/client";
import { homeworkRouter } from "#src/module/homework/transport/homework.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createHomeworkModule() {
  return {
    api: {},
    router: homeworkRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
