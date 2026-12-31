import type { FileDtoType, GetFileInputType } from "@workspace/contract/file/file.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { z } from "zod";
import { CompleteUploadUseCase } from "#src/module/file/application/complete-upload.use-case";
import { CreateUploadUseCase } from "#src/module/file/application/create-upload.use-case";
import {
  DELETE_OBJECTS_JOB,
  DeleteAbandonedFilesUseCase,
} from "#src/module/file/application/delete-abandoned-files.use-case";
import { FileAccessChecker, type FileAccessSourceType } from "#src/module/file/application/file-access.checker";
import { GetFileUseCase } from "#src/module/file/application/get-file.use-case";
import { GetUsedSpaceUseCase } from "#src/module/file/application/get-used-space.use-case";
import type { RecordingSpacePortType } from "#src/module/file/application/port/used-space.port";
import { FileSpaceDrizzleRepository } from "#src/module/file/infrastructure/file-space.drizzle.repository";
import { OpenFileUseCase } from "#src/module/file/application/open-file.use-case";
import { ReplaceFilesUseCase } from "#src/module/file/application/replace-files.use-case";
import { createFileTransaction, FileDrizzleRepository } from "#src/module/file/infrastructure/file.drizzle.repository";
import { createFileRouter } from "#src/module/file/transport/file.router";
import { createOpenFileHandler } from "#src/module/file/transport/open-file.handler";
import type { FileAccessPortType } from "#src/module/file/application/port/file.port";
import type { FilePortType } from "#src/shared/file/file.port";
import type { LoggerType } from "#src/shared/log/app.logger";
import { queueFilesDeletion } from "#src/module/file/application/queue-files-deletion";
import { countAttachedFiles, lockOwnedFiles } from "#src/module/file/infrastructure/owned-file.query";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import type { StoragePortType } from "#src/shared/service/storage/storage.port";

const deleteObjectsSchema = z.object({ storageKeys: z.array(z.string()) });

type FileModuleDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  services: { storage: StoragePortType };
  outbox: { bindTo: (client: DbClientType) => OutboxPortType };
  modules: () => FileAccessSourceType<TransactionType> & { recording: { api: RecordingSpacePortType } };
};

export function createFileModule({ db, logger, services: { storage }, outbox, modules }: FileModuleDepsType) {
  const files = new FileDrizzleRepository(db);
  const transaction = createFileTransaction({ db, modules, bindOutbox: outbox.bindTo });
  const openFile = new OpenFileUseCase(transaction, storage);
  const getFile = new GetFileUseCase(transaction);
  const deleteAbandoned = new DeleteAbandonedFilesUseCase(transaction);

  return {
    api: {
      bindTo: (tx: TransactionType) =>
        createFilePort(new FileDrizzleRepository(tx), new FileAccessChecker(modules, tx)),
      getFile: (scope: ScopeType, input: GetFileInputType) => getFile.execute(scope, input),
      handleOpen: createOpenFileHandler({ openFile, logger }),
    },
    router: createFileRouter({
      createUpload: new CreateUploadUseCase(files, storage),
      completeUpload: new CompleteUploadUseCase(files, storage),
      getFile,
      getUsedSpace: new GetUsedSpaceUseCase(new FileSpaceDrizzleRepository(db), () => modules().recording.api),
    }),
    events: {},
    outbox: {
      [DELETE_OBJECTS_JOB]: { run: ({ data }) => storage.delete(deleteObjectsSchema.parse(data).storageKeys) },
    },
    sweep: [{ name: DELETE_OBJECTS_JOB, run: (now) => deleteAbandoned.execute(now) }],
    fileAccess: {},
    channels: {},
    deletion: [
      {
        countLosses: async (userId) => ({ files: await countAttachedFiles(db, userId) }),
        beforeDelete: async (userId, tx) =>
          queueFilesDeletion(await lockOwnedFiles(tx, userId), outbox.bindTo(tx), new Date()),
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}

function createFilePort(files: FileDrizzleRepository, access: FileAccessPortType): FilePortType {
  const replaceFiles = new ReplaceFilesUseCase(files, access);

  return {
    replaceFiles: (scope, input) => replaceFiles.execute(scope, input),
    copyFiles: async (from, to) => {
      const attached = await files.listByTargets(from.type, [from.id]);
      await files.unlink(to);
      await files.link(
        to,
        attached.map(({ file }) => file.id),
      );
    },
    listFiles: async (type, ids) => {
      const byTarget = new Map<string, FileDtoType[]>(ids.map((id) => [id, []]));
      for (const { targetId, file } of await files.listByTargets(type, ids)) {
        byTarget.get(targetId)?.push(file);
      }
      return byTarget;
    },
  };
}
