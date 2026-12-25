import type { TransactionType } from "@workspace/database/client";
import { callRouter } from "#src/module/call/transport/call.router";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { VideoEventType } from "#src/shared/service/video/video.port";

export function createCallModule() {
  return {
    api: { handleVideoEvent: (_event: VideoEventType) => Promise.resolve() },
    router: callRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
