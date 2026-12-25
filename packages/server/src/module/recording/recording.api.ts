import type { DatabaseType, TransactionType } from "@workspace/database/client";
import { RecordingSpaceDrizzleRepository } from "#src/module/recording/infrastructure/recording-space.drizzle.repository";
import { recordingRouter } from "#src/module/recording/transport/recording.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export type RecordingApiType = {
  getUsedBytes: (tutorId: string) => Promise<number>;
};

export function createRecordingModule({ db }: { db: DatabaseType }) {
  const space = new RecordingSpaceDrizzleRepository(db);
  const api: RecordingApiType = { getUsedBytes: (tutorId) => space.getUsedBytes(tutorId) };

  return {
    api,
    router: recordingRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
