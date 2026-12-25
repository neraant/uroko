import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ListStudentsInputType, StudentPageType } from "@workspace/contract/student/student.schema";
import type { StudentRepositoryType } from "#src/module/student/application/port/student.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListStudentsUseCase {
  constructor(private readonly students: StudentRepositoryType) {}

  async execute(
    { workspace }: ScopeType,
    { cursor, limit, ...filters }: ListStudentsInputType,
  ): Promise<StudentPageType> {
    const rows = await this.students.listByTutor({
      ...filters,
      tutorId: workspace.userId,
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    const { items, nextCursor } = toPage(rows, limit);

    return {
      items: items.map((student) => ({ ...student, nextLessonAt: null, debt: null })),
      nextCursor,
    };
  }
}
