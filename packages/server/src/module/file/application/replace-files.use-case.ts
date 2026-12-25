import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { FileAccessPortType, FileRepositoryType } from "#src/module/file/application/port/file.port";
import { type FileType, isOwnUnsent } from "#src/module/file/domain/file.entity";
import { FileErrors } from "#src/module/file/domain/file.error";
import type { ReplaceFilesInputType } from "#src/shared/file/file.port";

export class ReplaceFilesUseCase {
  constructor(
    private readonly files: FileRepositoryType,
    private readonly access: FileAccessPortType,
  ) {}

  async execute(scope: ScopeType, { target, spaceOwnerId, fileIds }: ReplaceFilesInputType): Promise<void> {
    const current = await this.files.listByTargets(target.type, [target.id]);
    const currentIds = new Set(current.map(({ file }) => file.id));
    const ids = [...new Set(fileIds)];
    const addedIds = ids.filter((id) => !currentIds.has(id));

    const added = await this.files.lockByIds(addedIds);
    if (added.length !== addedIds.length) {
      throw FileErrors.notFound();
    }
    for (const file of added) {
      if (!(await this.canAdd(scope, file, spaceOwnerId))) {
        throw FileErrors.notFound();
      }
    }

    await this.files.setOwner(addedIds, spaceOwnerId);
    await this.files.unlink(target);
    await this.files.link(target, ids);
  }

  // A link gives access. A student who lost access to a file must not get it back by sending its ID again.
  private async canAdd(scope: ScopeType, file: FileType, spaceOwnerId: string): Promise<boolean> {
    if (file.status !== "ready") {
      return false;
    }
    const targets = await this.files.listTargets(file.id);
    if (targets.length === 0) {
      return isOwnUnsent(scope, file);
    }
    const isOwn = file.ownerId === scope.workspace.userId && file.ownerId === spaceOwnerId;
    return isOwn && this.access.canOpenAny(scope, targets);
  }
}
