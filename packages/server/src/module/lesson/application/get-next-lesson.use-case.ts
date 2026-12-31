import type { NextLessonDtoType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { LessonAccessQuery } from "#src/module/lesson/application/lesson-access.query";
import type { LessonPeoplePortType } from "#src/module/lesson/application/port/lesson.port";

export class GetNextLessonUseCase {
  constructor(
    private readonly access: Pick<LessonAccessQuery, "findNextAsStudent">,
    private readonly getPeople: () => LessonPeoplePortType,
  ) {}

  async execute(scope: ScopeType): Promise<NextLessonDtoType> {
    const lesson = await this.access.findNextAsStudent(scope);
    if (!lesson) {
      return { lesson: null };
    }
    const { id, tutorId, groupId, topic, startsAt, endsAt, format } = lesson;
    const { users, groups } = this.getPeople();
    const tutor = await users.findWorkspace(tutorId);
    const groupName = groupId && ((await groups.listNames([groupId])).get(groupId) ?? null);
    return { lesson: { id, groupName, tutorName: tutor?.name ?? "", topic, startsAt, endsAt, format } };
  }
}
