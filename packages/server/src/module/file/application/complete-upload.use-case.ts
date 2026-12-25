import type { CompleteUploadInputType, FileDtoType } from "@workspace/contract/file/file.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toFileDto } from "#src/module/file/application/mapper/file.mapper";
import type { FileRepositoryType } from "#src/module/file/application/port/file.port";
import { FileErrors } from "#src/module/file/domain/file.error";
import type { StoragePortType } from "#src/shared/service/storage/storage.port";

export class CompleteUploadUseCase {
  constructor(
    private readonly files: FileRepositoryType,
    private readonly storage: Pick<StoragePortType, "head" | "delete">,
  ) {}

  async execute({ actor }: ScopeType, { id }: CompleteUploadInputType): Promise<FileDtoType> {
    const file = await this.files.findById(id);
    if (!file || file.uploadedBy !== actor.userId) {
      throw FileErrors.notFound();
    }
    if (file.status === "ready") {
      return toFileDto(file);
    }

    const stored = await this.storage.head(file.storageKey);
    if (!stored) {
      throw FileErrors.uploadFailed();
    }
    if (stored.size !== file.size || stored.contentType !== file.contentType) {
      await this.storage.delete([file.storageKey]);
      throw FileErrors.uploadFailed();
    }

    if (!(await this.files.markReadyIfExists(id))) {
      throw FileErrors.notFound();
    }
    return toFileDto(file);
  }
}
