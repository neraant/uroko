import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { requireOwnBoard } from "#src/module/board/application/board.access";
import type { BoardRepositoryType } from "#src/module/board/application/port/board.port";
import { type BoardSyncType, getMissingChange } from "#src/module/board/domain/board-document";

export class ReadBoardUseCase {
  constructor(private readonly boards: BoardRepositoryType) {}

  async execute(scope: ScopeType, input: { id: string; stateVector?: Uint8Array }): Promise<BoardSyncType> {
    await requireOwnBoard(this.boards, scope, input.id);
    return getMissingChange(await this.boards.listChanges(input.id), input.stateVector);
  }
}
