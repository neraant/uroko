import type { BoardIdInputType } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAccess } from "#src/module/board/application/board.access";
import type { BoardLibraryRepositoryType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

export class DeleteBoardUseCase {
  constructor(
    private readonly boards: BoardLibraryRepositoryType,
    private readonly access: BoardAccess,
  ) {}

  async execute({ workspace }: ScopeType, { id }: BoardIdInputType): Promise<void> {
    if (!(await this.boards.delete({ id, tutorId: workspace.userId }))) {
      throw BoardErrors.notFound();
    }
    this.access.forgetRights();
  }
}
