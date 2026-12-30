import { randomUUID } from "node:crypto";
import type { CreateLessonInputType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { LessonAudienceQuery } from "#src/module/lesson/application/lesson-audience.query";
import type { LessonTransactionType } from "#src/module/lesson/application/port/lesson.port";
import { createLesson } from "#src/module/lesson/domain/lesson.entity";

export class CreateLessonUseCase {
  constructor(private readonly transaction: LessonTransactionType) {}

  async execute(
    { actor, workspace }: ScopeType,
    { studentId, groupId, price, ...input }: CreateLessonInputType,
  ): Promise<{ id: string }> {
    return this.transaction(async ({ lessons, people, notifyCreated, publish, completeIfEnded, outbox }) => {
      if (groupId !== null) {
        await lessons.lockGroup(groupId);
      }
      const { audience, currency, groupName, students } = await new LessonAudienceQuery(people).load(workspace.userId, {
        studentId,
        groupId,
      });
      const lesson = createLesson({
        ...input,
        id: randomUUID(),
        tutorId: workspace.userId,
        audience,
        basePrice: { price, currency },
      });
      await lessons.insert(lesson);
      await publish({ type: "lesson.changed", actorId: actor.userId, lessonId: lesson.id });
      await completeIfEnded([lesson.id], actor.userId);
      await outbox.rescheduleSweep();

      if (lesson.startsAt > new Date()) {
        const { id, startsAt, endsAt } = lesson;
        for (const student of students) {
          if (student.userId !== null) {
            const studentName = groupName === null ? student.name : null;
            await notifyCreated({
              userId: student.userId,
              studentId: student.id,
              lesson: { id, startsAt, endsAt, tutorName: workspace.name, studentName, groupName },
            });
          }
        }
      }
      return { id: lesson.id };
    });
  }
}
