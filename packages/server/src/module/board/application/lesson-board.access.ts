import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { LessonPortType, OpenedLessonType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

export class LessonBoardAccess {
  constructor(private readonly lessons: () => LessonPortType) {}

  async requireView(scope: ScopeType, lessonId: string): Promise<OpenedLessonType> {
    const [opened] = await this.lessons().openMany(scope, [lessonId]);
    if (!opened || opened.access === "history") {
      throw BoardErrors.lessonNotFound();
    }
    return opened;
  }

  async requireTutor(scope: ScopeType, lessonId: string): Promise<OpenedLessonType> {
    const opened = await this.requireView(scope, lessonId);
    if (opened.studentId !== null) {
      throw BoardErrors.lessonNotFound();
    }
    return opened;
  }
}
