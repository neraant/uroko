import type { UsedSpaceType } from "@workspace/contract/file/file.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  FileSpaceRepositoryType,
  RecordingSpacePortType,
} from "#src/module/file/application/port/used-space.port";

export class GetUsedSpaceUseCase {
  constructor(
    private readonly files: FileSpaceRepositoryType,
    private readonly getRecordings: () => RecordingSpacePortType,
  ) {}

  async execute({ workspace }: ScopeType): Promise<UsedSpaceType> {
    const [filesBytes, recordingsBytes] = await Promise.all([
      this.files.sumAttachedFiles(workspace.userId),
      this.getRecordings().getUsedBytes(workspace.userId),
    ]);
    return { filesBytes, recordingsBytes };
  }
}
