import type { BoardIdInputType } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAnnouncer } from "#src/module/board/application/board.announcer";
import type {
  BoardLibraryRepositoryType,
  LessonBoardRepositoryType,
  LessonPortType,
} from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

export class DeleteBoardUseCase {
  constructor(
    private readonly boards: Pick<BoardLibraryRepositoryType, "delete"> &
      Pick<LessonBoardRepositoryType, "listLessonIds">,
    private readonly lessons: () => LessonPortType,
    private readonly announcer: BoardAnnouncer,
  ) {}

  async execute(scope: ScopeType, { id }: BoardIdInputType): Promise<void> {
    const tutorId = scope.workspace.userId;
    const lessons = await this.lessons().openMany(scope, await this.boards.listLessonIds(id));
    if (!(await this.boards.delete({ id, tutorId }))) {
      throw BoardErrors.notFound();
    }
    await this.announcer.announceAccess(id, { tutorId, lessons });
  }
}
