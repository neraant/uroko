import { randomUUID } from "node:crypto";
import { type BoardDtoType, BoardKind, type CreateBoardInputType } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAnnouncer } from "#src/module/board/application/board.announcer";
import type { LessonBoardAccess } from "#src/module/board/application/lesson-board.access";
import type { BoardCreationTransactionType } from "#src/module/board/application/port/board.port";

export class CreateBoardUseCase {
  constructor(
    private readonly transaction: BoardCreationTransactionType,
    private readonly access: LessonBoardAccess,
    private readonly announcer: BoardAnnouncer,
  ) {}

  async execute(scope: ScopeType, { name, lessonId }: CreateBoardInputType): Promise<BoardDtoType> {
    if (lessonId !== undefined) {
      await this.access.requireTutor(scope, lessonId);
    }
    const board = { id: randomUUID(), kind: BoardKind.Board, name };
    await this.transaction(async ({ boards }) => {
      await boards.insert({ ...board, tutorId: scope.workspace.userId });
      if (lessonId !== undefined) {
        await boards.attach({ id: board.id, lessonId });
      }
    });
    if (lessonId !== undefined) {
      await this.announcer.announceLessonBoards([lessonId]);
    }
    return { ...board, canDraw: true, isTutor: true };
  }
}
