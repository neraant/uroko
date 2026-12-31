import type { BoardPageType, ListBoardsInputType } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardLibraryRepositoryType } from "#src/module/board/application/port/board.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListBoardsUseCase {
  constructor(private readonly boards: BoardLibraryRepositoryType) {}

  async execute({ workspace }: ScopeType, { kind, cursor, limit }: ListBoardsInputType): Promise<BoardPageType> {
    const boards = await this.boards.listByTutor({
      tutorId: workspace.userId,
      kind,
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    const { items, nextCursor } = toPage(
      boards.map((board) => ({ ...board, createdAt: board.changedAt })),
      limit,
    );
    return { items: items.map(({ createdAt: _createdAt, ...board }) => board), nextCursor };
  }
}
