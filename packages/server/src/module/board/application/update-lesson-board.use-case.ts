import type { UpdateLessonBoardInputType } from "@workspace/contract/board/lesson-board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAnnouncer } from "#src/module/board/application/board.announcer";
import type { LessonBoardAccess } from "#src/module/board/application/lesson-board.access";
import type { LessonBoardRepositoryType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

export class UpdateLessonBoardUseCase {
  constructor(
    private readonly access: LessonBoardAccess,
    private readonly boards: Pick<LessonBoardRepositoryType, "updateInLesson">,
    private readonly announcer: BoardAnnouncer,
  ) {}

  async execute(scope: ScopeType, input: UpdateLessonBoardInputType): Promise<void> {
    const opened = await this.access.requireTutor(scope, input.lessonId);
    if (!(await this.boards.updateInLesson(input))) {
      throw BoardErrors.notFound();
    }
    await this.announcer.announceAccess(input.id, { tutorId: scope.workspace.userId, lessons: [opened] });
  }
}
