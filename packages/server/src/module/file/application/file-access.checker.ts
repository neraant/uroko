import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { FileAccessPortType } from "#src/module/file/application/port/file.port";
import type { FileTargetType } from "#src/shared/file/file.port";
import type { FileAccessCheckType } from "#src/shared/module/app.module";

export type FileAccessSourceType<TTransaction> = Record<
  string,
  { fileAccess: Record<string, FileAccessCheckType<TTransaction>> }
>;

export class FileAccessChecker<TTransaction> implements FileAccessPortType {
  constructor(
    private readonly modules: () => FileAccessSourceType<TTransaction>,
    private readonly tx: TTransaction,
  ) {}

  async canOpenAny(scope: ScopeType, targets: FileTargetType[]): Promise<boolean> {
    const sources = Object.values(this.modules()).map(({ fileAccess }) => fileAccess);
    for (const { type, id } of targets) {
      for (const source of sources) {
        if (await source[type]?.(scope, id, this.tx)) {
          return true;
        }
      }
    }
    return false;
  }
}
