import type { FileTransactionType } from "#src/module/file/application/port/file.port";

export const DELETE_OBJECTS_JOB = "file.deleteObjects";

const KEEP_UNSENT_MS = 24 * 60 * 60_000;
const BATCH_SIZE = 100;

export class DeleteAbandonedFilesUseCase {
  constructor(private readonly transaction: FileTransactionType) {}

  async execute(now: Date): Promise<void> {
    const createdBefore = new Date(now.getTime() - KEEP_UNSENT_MS);
    let deletedCount;
    do {
      deletedCount = await this.deleteBatch(createdBefore);
    } while (deletedCount > 0);
  }

  private deleteBatch(createdBefore: Date): Promise<number> {
    return this.transaction(async ({ files, outbox }) => {
      const { storageKeys } = await files.deleteAbandoned(createdBefore, BATCH_SIZE);
      if (storageKeys.length > 0) {
        await outbox.add({ kind: DELETE_OBJECTS_JOB, data: { storageKeys } });
      }
      return storageKeys.length;
    });
  }
}
