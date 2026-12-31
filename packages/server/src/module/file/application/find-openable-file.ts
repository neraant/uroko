import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { FileTransactionType } from "#src/module/file/application/port/file.port";
import { type FileType, isOwnUnsent } from "#src/module/file/domain/file.entity";
import { FileErrors } from "#src/module/file/domain/file.error";

export async function findOpenableFile(
  transaction: FileTransactionType,
  scope: ScopeType,
  id: string,
): Promise<FileType> {
  return transaction(async ({ files, access }) => {
    const file = await files.findById(id);
    if (file?.status !== "ready") {
      throw FileErrors.notFound();
    }
    const targets = await files.listTargets(id);
    const canOpen = targets.length === 0 ? isOwnUnsent(scope, file) : await access.canOpenAny(scope, targets);
    if (!canOpen) {
      throw FileErrors.notFound();
    }
    return file;
  });
}
