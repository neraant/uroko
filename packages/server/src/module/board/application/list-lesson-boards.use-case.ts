import type { LessonBoardsDtoType, ListLessonBoardsInputType } from "@workspace/contract/board/lesson-board.schema";
import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { LessonBoardAccess } from "#src/module/board/application/lesson-board.access";
import type { LessonBoardRepositoryType } from "#src/module/board/application/port/board.port";

export class ListLessonBoardsUseCase {
  constructor(
    private readonly access: LessonBoardAccess,
    private readonly boards: Pick<LessonBoardRepositoryType, "listOfLesson">,
  ) {}

  async execute(scope: ScopeType, { lessonId }: ListLessonBoardsInputType): Promise<LessonBoardsDtoType> {
    const { lesson, studentId } = await this.access.requireView(scope, lessonId);
    const isTutor = studentId === null;
    const boards = await this.boards.listOfLesson(lessonId);
    return {
      isTutor,
      isLessonOver: lesson.status !== LessonStatus.Scheduled,
      boards: isTutor ? boards : boards.filter(({ isOpenToStudents }) => isOpenToStudents),
    };
  }
}
