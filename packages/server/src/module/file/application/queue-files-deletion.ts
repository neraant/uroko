import { UPLOAD_LINK_SECONDS } from "#src/module/file/application/create-upload.use-case";
import { DELETE_OBJECTS_JOB } from "#src/module/file/application/delete-abandoned-files.use-case";
import type { FileType } from "#src/module/file/domain/file.entity";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

const BATCH_SIZE = 100;

export async function queueFilesDeletion(
  files: Pick<FileType, "storageKey" | "status">[],
  outbox: OutboxPortType,
  now: Date,
): Promise<void> {
  await queue(files, outbox, now);
  const uploadLinksExpireAt = new Date(now.getTime() + UPLOAD_LINK_SECONDS * 1000);
  const uploading = files.filter(({ status }) => status === "uploading");
  await queue(uploading, outbox, uploadLinksExpireAt);
}

async function queue(files: Pick<FileType, "storageKey">[], outbox: OutboxPortType, runAt: Date): Promise<void> {
  for (let start = 0; start < files.length; start += BATCH_SIZE) {
    const storageKeys = files.slice(start, start + BATCH_SIZE).map(({ storageKey }) => storageKey);
    await outbox.add({ kind: DELETE_OBJECTS_JOB, data: { storageKeys }, runAt });
  }
}
