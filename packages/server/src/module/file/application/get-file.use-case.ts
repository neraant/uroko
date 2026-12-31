import type { FileDtoType, GetFileInputType } from "@workspace/contract/file/file.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { findOpenableFile } from "#src/module/file/application/find-openable-file";
import { toFileDto } from "#src/module/file/application/mapper/file.mapper";
import type { FileTransactionType } from "#src/module/file/application/port/file.port";

export class GetFileUseCase {
  constructor(private readonly transaction: FileTransactionType) {}

  async execute(scope: ScopeType, { id }: GetFileInputType): Promise<FileDtoType> {
    return toFileDto(await findOpenableFile(this.transaction, scope, id));
  }
}
