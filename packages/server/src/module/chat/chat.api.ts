import type { TransactionType } from "@workspace/database/client";
import { chatRouter } from "#src/module/chat/transport/chat.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createChatModule() {
  return {
    api: {},
    router: chatRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
