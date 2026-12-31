import { type ChangeLessonInputType, ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { LessonAudienceQuery } from "#src/module/lesson/application/lesson-audience.query";
import { type LessonChangeType, notifyRescheduled } from "#src/module/lesson/application/notify-participants";
import { changeSeriesParts } from "#src/module/lesson/application/change-series-parts";
import type { SeriesContextType, SeriesTransactionType } from "#src/module/lesson/application/port/lesson-series.port";
import {
  type AudienceRefType,
  changeLesson,
  type EditableLessonType,
  isUpcoming,
} from "#src/module/lesson/domain/lesson-series.entity";
import { LessonSeriesErrors } from "#src/module/lesson/domain/lesson-series.error";

export class ChangeLessonUseCase {
  constructor(private readonly transaction: SeriesTransactionType) {}

  async execute({ actor, workspace }: ScopeType, input: ChangeLessonInputType): Promise<void> {
    await this.transaction(async (context) => {
      const now = new Date();
      const changes =
        input.scope === ChangeScope.Lesson
          ? await this.changeOne(context, { actor, workspace }, input, now)
          : await changeSeriesParts(context, {
              tutorId: workspace.userId,
              lessonId: input.id,
              scope: input.scope,
              now,
              getChanges: () => input.changes,
            });

      for (const { lesson } of changes) {
        await context.publish({ type: "lesson.changed", actorId: actor.userId, lessonId: lesson.id });
      }
      await context.completeIfEnded(
        changes.map(({ lesson }) => lesson.id),
        actor.userId,
      );
      await context.outbox.rescheduleSweep();
      await notifyRescheduled(context, { tutor: workspace, changes, reason: input.rescheduleReason, now });
    });
  }

  private async changeOne(
    { series: repository, people, publish }: SeriesContextType,
    { actor, workspace: { userId: tutorId } }: ScopeType,
    { id, changes }: ChangeLessonInputType,
    now: Date,
  ): Promise<LessonChangeType[]> {
    const lesson = await repository.findLessonForUpdate(id);
    if (lesson?.tutorId !== tutorId) throw LessonSeriesErrors.notFound();
    if (!isUpcoming(lesson, now)) throw LessonSeriesErrors.nothingToChange();
    if (lesson.groupId !== null) {
      await repository.lockGroup(lesson.groupId);
    }

    const { audience } = await new LessonAudienceQuery(people).load(tutorId, toAudienceRef(lesson));
    const changed = changeLesson(lesson, changes, audience);
    await repository.saveLessons([changed]);
    if (changed.format !== lesson.format || changed.meetUrl !== lesson.meetUrl) {
      await publish({ type: "lesson.placeChanged", actorId: actor.userId, lessonId: id });
    }
    return [{ lesson: changed, previous: lesson }];
  }
}

const toAudienceRef = ({ studentId, groupId }: EditableLessonType): AudienceRefType =>
  studentId === null ? { studentId, groupId: groupId ?? "" } : { studentId, groupId: null };
