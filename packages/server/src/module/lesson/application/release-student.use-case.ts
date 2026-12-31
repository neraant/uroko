import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { notifyCancelled } from "#src/module/lesson/application/notify-participants";
import type { SeriesContextType } from "#src/module/lesson/application/port/lesson-series.port";
import type { SyncGroupMembersUseCase } from "#src/module/lesson/application/sync-group-members.use-case";
import { endSeries, stopGenerating } from "#src/module/lesson/domain/lesson-series.entity";

type ReleaseStudentDepsType = {
  context: SeriesContextType;
  groups: { listGroupIds(studentId: string): Promise<string[]> };
  groupLessons: Pick<SyncGroupMembersUseCase, "removeMember">;
};

export class ReleaseStudentUseCase {
  constructor(private readonly deps: ReleaseStudentDepsType) {}

  async execute(
    scope: ScopeType,
    { studentId, cancelLessons }: { studentId: string; cancelLessons: boolean },
  ): Promise<void> {
    if (cancelLessons) {
      await this.cancelLessons(scope, studentId);
      await this.leaveGroupLessons(studentId);
      return;
    }
    const { series: repository } = this.deps.context;
    for (const series of await repository.listOfStudentForUpdate(studentId)) {
      await repository.save(stopGenerating(series));
    }
  }

  private async cancelLessons({ actor, workspace }: ScopeType, studentId: string): Promise<void> {
    const { series: repository, publish, outbox } = this.deps.context;
    const now = new Date();
    const allSeries = await repository.listOfStudentForUpdate(studentId);
    const lessons = await repository.listUpcomingOfStudentForUpdate(studentId, now);

    for (const series of allSeries) {
      const [firstDate] = lessons
        .flatMap(({ seriesId, seriesDate }) => (seriesId === series.id ? [seriesDate] : []))
        .toSorted();
      await repository.save(firstDate === undefined ? stopGenerating(series) : endSeries(series, firstDate));
    }
    await repository.cancelLessons(
      lessons.map(({ id }) => id),
      { reason: null, isCharged: false },
    );
    for (const { id } of lessons) {
      await publish({ type: "lesson.cancelled", actorId: actor.userId, lessonId: id });
    }
    await outbox.rescheduleSweep();
    await notifyCancelled(this.deps.context, { tutor: workspace, lessons, reason: undefined, now });
  }

  private async leaveGroupLessons(studentId: string): Promise<void> {
    const groupIds = await this.deps.groups.listGroupIds(studentId);
    for (const groupId of groupIds.toSorted()) {
      await this.deps.groupLessons.removeMember(groupId, studentId);
    }
  }
}
