import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ListStudentsInputType, StudentPageType } from "@workspace/contract/student/student.schema";
import type {
  GroupPortType,
  LessonPortType,
  StudentRepositoryType,
} from "#src/module/student/application/port/student.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListStudentsUseCase {
  constructor(
    private readonly students: StudentRepositoryType,
    private readonly lessons: () => LessonPortType,
    private readonly groups: () => GroupPortType,
  ) {}

  async execute(
    { workspace }: ScopeType,
    { cursor, limit, groupId, ...filters }: ListStudentsInputType,
  ): Promise<StudentPageType> {
    const group = groupId === undefined ? undefined : await this.groups().findOfTutor(workspace.userId, groupId);
    const rows = await this.students.listByTutor({
      ...filters,
      ids: group === undefined ? undefined : (group?.members.map(({ studentId }) => studentId) ?? []),
      tutorId: workspace.userId,
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    const { items, nextCursor } = toPage(rows, limit);
    const nextLessons = await this.lessons().listNext(items.map(({ id }) => id));

    return {
      items: items.map((student) => ({
        ...student,
        nextLessonAt: nextLessons.get(student.id)?.startsAt ?? null,
        debt: null,
      })),
      nextCursor,
    };
  }
}
