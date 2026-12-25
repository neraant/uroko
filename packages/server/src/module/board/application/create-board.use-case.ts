import { randomUUID } from "node:crypto";
import type { BoardDtoType, CreateBoardInputType } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardRepositoryType } from "#src/module/board/application/port/board.port";

export class CreateBoardUseCase {
  constructor(private readonly boards: BoardRepositoryType) {}

  async execute({ workspace }: ScopeType, { name }: CreateBoardInputType): Promise<BoardDtoType> {
    const id = randomUUID();
    await this.boards.insert({ id, tutorId: workspace.userId, name });
    return { id, name, canDraw: true };
  }
}
