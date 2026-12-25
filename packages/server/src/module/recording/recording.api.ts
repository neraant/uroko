import type { TransactionType } from "@workspace/database/client";
import { recordingRouter } from "#src/module/recording/transport/recording.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createRecordingModule() {
  return {
    api: {},
    router: recordingRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
