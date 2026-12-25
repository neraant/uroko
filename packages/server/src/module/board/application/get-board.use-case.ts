import type { BoardDtoType } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAccess } from "#src/module/board/application/board.access";

export class GetBoardUseCase {
  constructor(private readonly access: BoardAccess) {}

  async execute(scope: ScopeType, { id }: { id: string }): Promise<BoardDtoType> {
    const { name, canDraw } = await this.access.requireView(scope, id);
    return { id, name, canDraw };
  }
}
