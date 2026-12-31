import { LessonFormat, type SetMeetLinkInputType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { SeriesTransactionType } from "#src/module/lesson/application/port/lesson-series.port";
import { lockScheduledLesson } from "#src/module/lesson/application/scheduled-lesson.query";

export class SetMeetLinkUseCase {
  constructor(private readonly transaction: SeriesTransactionType) {}

  async execute({ actor, workspace }: ScopeType, { id, meetUrl }: SetMeetLinkInputType): Promise<void> {
    await this.transaction(async ({ series: repository, publish }) => {
      const lesson = await lockScheduledLesson(repository, workspace.userId, id);
      await repository.saveLessons([{ ...lesson, format: LessonFormat.Meet, meetUrl }]);
      await publish({ type: "lesson.changed", actorId: actor.userId, lessonId: id });
      await publish({ type: "lesson.placeChanged", actorId: actor.userId, lessonId: id });
    });
  }
}
