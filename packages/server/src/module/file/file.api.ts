import type { DatabaseType, TransactionType } from "@workspace/database/client";
import { GetUsedSpaceUseCase } from "#src/module/file/application/get-used-space.use-case";
import type { RecordingSpacePortType } from "#src/module/file/application/port/used-space.port";
import { FileSpaceDrizzleRepository } from "#src/module/file/infrastructure/file-space.drizzle.repository";
import { createFileRouter } from "#src/module/file/transport/file.router";
import type { AppModuleType } from "#src/shared/module/app.module";

type FileModuleDepsType = {
  db: DatabaseType;
  modules: () => { recording: { api: RecordingSpacePortType } };
};

export function createFileModule({ db, modules }: FileModuleDepsType) {
  return {
    api: {},
    router: createFileRouter({
      getUsedSpace: new GetUsedSpaceUseCase(new FileSpaceDrizzleRepository(db), () => modules().recording.api),
    }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
