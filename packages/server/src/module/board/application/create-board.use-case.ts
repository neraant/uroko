import { randomUUID } from "node:crypto";
import { type BoardDtoType, BoardKind, type CreateBoardInputType } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardRepositoryType } from "#src/module/board/application/port/board.port";

export class CreateBoardUseCase {
  constructor(private readonly boards: BoardRepositoryType) {}

  async execute({ workspace }: ScopeType, { name }: CreateBoardInputType): Promise<BoardDtoType> {
    const board = { id: randomUUID(), kind: BoardKind.Board, name };
    await this.boards.insert({ ...board, tutorId: workspace.userId });
    return { ...board, canDraw: true };
  }
}
