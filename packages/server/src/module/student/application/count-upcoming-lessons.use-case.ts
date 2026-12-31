import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canEditStudent } from "@workspace/contract/student/student.permission";
import type { UpcomingLessonsDtoType } from "@workspace/contract/student/student.schema";
import type { LessonPortType, StudentRepositoryType } from "#src/module/student/application/port/student.port";
import { StudentErrors } from "#src/module/student/domain/student.error";

export class CountUpcomingLessonsUseCase {
  constructor(
    private readonly students: StudentRepositoryType,
    private readonly lessons: () => LessonPortType,
  ) {}

  async execute(scope: ScopeType, { id }: { id: string }): Promise<UpcomingLessonsDtoType> {
    const student = await this.students.findById(id);
    if (!student || !canEditStudent(scope, student)) {
      throw StudentErrors.notFound();
    }
    return this.lessons().countUpcoming(id);
  }
}
