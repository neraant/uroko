import { FileKind, getFileType } from "@workspace/contract/file/file.type";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { FileTransactionType } from "#src/module/file/application/port/file.port";
import { type FileType, isOwnUnsent } from "#src/module/file/domain/file.entity";
import { FileErrors } from "#src/module/file/domain/file.error";
import type { StoragePortType } from "#src/shared/service/storage/storage.port";

const DOWNLOAD_LINK_SECONDS = 60;

type OpenFileInputType = { id: string; isDownload: boolean };

export class OpenFileUseCase {
  constructor(
    private readonly transaction: FileTransactionType,
    private readonly storage: Pick<StoragePortType, "createDownloadUrl">,
  ) {}

  async execute(scope: ScopeType, { id, isDownload }: OpenFileInputType): Promise<string> {
    const file = await this.findOpenable(scope, id);
    if (!file) {
      throw FileErrors.notFound();
    }

    const opensInside = (getFileType(file.name)?.kind ?? FileKind.Other) !== FileKind.Other;
    return this.storage.createDownloadUrl({
      key: file.storageKey,
      fileName: file.name,
      disposition: opensInside && !isDownload ? "inline" : "attachment",
      expiresInSeconds: DOWNLOAD_LINK_SECONDS,
    });
  }

  private findOpenable(scope: ScopeType, id: string): Promise<FileType | null> {
    return this.transaction(async ({ files, access }) => {
      const file = await files.findById(id);
      if (file?.status !== "ready") {
        return null;
      }
      const targets = await files.listTargets(id);
      const canOpen = targets.length === 0 ? isOwnUnsent(scope, file) : await access.canOpenAny(scope, targets);
      return canOpen ? file : null;
    });
  }
}
