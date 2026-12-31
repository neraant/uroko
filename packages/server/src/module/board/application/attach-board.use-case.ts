import { BoardKind } from "@workspace/contract/board/board.schema";
import type { LessonBoardInputType } from "@workspace/contract/board/lesson-board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAnnouncer } from "#src/module/board/application/board.announcer";
import type { LessonBoardAccess } from "#src/module/board/application/lesson-board.access";
import type { BoardRepositoryType, LessonBoardRepositoryType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

export class AttachBoardUseCase {
  constructor(
    private readonly access: LessonBoardAccess,
    private readonly boards: Pick<BoardRepositoryType, "findById"> & Pick<LessonBoardRepositoryType, "attach">,
    private readonly announcer: BoardAnnouncer,
  ) {}

  async execute(scope: ScopeType, { id, lessonId }: LessonBoardInputType): Promise<void> {
    await this.access.requireTutor(scope, lessonId);
    const board = await this.boards.findById(id);
    if (board?.tutorId !== scope.workspace.userId || board.workId !== null) {
      throw BoardErrors.notFound();
    }
    if (board.kind === BoardKind.Template) {
      throw BoardErrors.templateNotAttachable();
    }
    await this.boards.attach({ id, lessonId });
    await this.announcer.announceLessonBoards([lessonId]);
  }
}
