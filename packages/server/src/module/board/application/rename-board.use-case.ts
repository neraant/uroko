import type { RenameBoardInputType } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardLibraryRepositoryType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

export class RenameBoardUseCase {
  constructor(private readonly boards: BoardLibraryRepositoryType) {}

  async execute({ workspace }: ScopeType, { id, name }: RenameBoardInputType): Promise<void> {
    if (!(await this.boards.rename({ id, tutorId: workspace.userId, name }))) {
      throw BoardErrors.notFound();
    }
  }
}
