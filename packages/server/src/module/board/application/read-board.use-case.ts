import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAccess } from "#src/module/board/application/board.access";
import type { BoardRepositoryType } from "#src/module/board/application/port/board.port";
import { type BoardSyncType, getMissingChange } from "#src/module/board/domain/board-document";

export class ReadBoardUseCase {
  constructor(
    private readonly boards: BoardRepositoryType,
    private readonly access: BoardAccess,
  ) {}

  async execute(scope: ScopeType, input: { id: string; stateVector?: Uint8Array }): Promise<BoardSyncType> {
    await this.access.requireView(scope, input.id);
    return getMissingChange(await this.boards.listChanges(input.id), input.stateVector);
  }
}
