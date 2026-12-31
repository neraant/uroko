import { randomUUID } from "node:crypto";
import { type BoardDtoType, BoardKind, type CopyBoardInputType } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAnnouncer } from "#src/module/board/application/board.announcer";
import type { LessonBoardAccess } from "#src/module/board/application/lesson-board.access";
import type { BoardCopyTransactionType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";
import { mergeChanges } from "#src/module/board/domain/board-document";
import { FileTarget } from "#src/shared/file/file.port";

export class CopyBoardUseCase {
  constructor(
    private readonly transaction: BoardCopyTransactionType,
    private readonly access: LessonBoardAccess,
    private readonly announcer: BoardAnnouncer,
  ) {}

  async execute(scope: ScopeType, { id, name, kind, lessonId }: CopyBoardInputType): Promise<BoardDtoType> {
    if (lessonId !== undefined) {
      if (kind === BoardKind.Template) {
        throw BoardErrors.templateNotAttachable();
      }
      await this.access.requireTutor(scope, lessonId);
    }

    const tutorId = scope.workspace.userId;
    const copy = { id: randomUUID(), kind, name };
    await this.transaction(async ({ boards, files }) => {
      if (!(await boards.lockOfTutor({ id, tutorId }))) {
        throw BoardErrors.notFound();
      }

      const state = mergeChanges(await boards.listChanges(id));
      await boards.insert({ ...copy, tutorId, state });
      await files.copyFiles({ type: FileTarget.Board, id }, { type: FileTarget.Board, id: copy.id });
      if (lessonId !== undefined) {
        await boards.attach({ id: copy.id, lessonId });
      }
    });
    if (lessonId !== undefined) {
      await this.announcer.announceLessonBoards([lessonId]);
    }
    return { ...copy, canDraw: true, isTutor: true };
  }
}
