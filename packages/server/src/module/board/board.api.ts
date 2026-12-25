import type { TransactionType } from "@workspace/database/client";
import { boardRouter } from "#src/module/board/transport/board.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createBoardModule() {
  return {
    api: {},
    router: boardRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
