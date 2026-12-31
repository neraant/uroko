import { FileKind, getFileType } from "@workspace/contract/file/file.type";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { findOpenableFile } from "#src/module/file/application/find-openable-file";
import type { FileTransactionType } from "#src/module/file/application/port/file.port";
import type { StoragePortType } from "#src/shared/service/storage/storage.port";

const DOWNLOAD_LINK_SECONDS = 60;

type OpenFileInputType = { id: string; isDownload: boolean };

export class OpenFileUseCase {
  constructor(
    private readonly transaction: FileTransactionType,
    private readonly storage: Pick<StoragePortType, "createDownloadUrl">,
  ) {}

  async execute(scope: ScopeType, { id, isDownload }: OpenFileInputType): Promise<string> {
    const file = await findOpenableFile(this.transaction, scope, id);
    const opensInside = (getFileType(file.name)?.kind ?? FileKind.Other) !== FileKind.Other;
    return this.storage.createDownloadUrl({
      key: file.storageKey,
      fileName: file.name,
      disposition: opensInside && !isDownload ? "inline" : "attachment",
      expiresInSeconds: DOWNLOAD_LINK_SECONDS,
    });
  }
}
