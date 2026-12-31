import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canEditStudent } from "@workspace/contract/student/student.permission";
import type { ArchiveStudentInputType, StudentDtoType } from "@workspace/contract/student/student.schema";
import { toStudentDto } from "#src/module/student/application/mapper/student.mapper";
import type { ArchivePortsType, StudentTransactionType } from "#src/module/student/application/port/student.port";
import { StudentErrors } from "#src/module/student/domain/student.error";

export class ArchiveStudentUseCase {
  constructor(private readonly transaction: StudentTransactionType<ArchivePortsType>) {}

  async execute(scope: ScopeType, { id, cancelLessons }: ArchiveStudentInputType): Promise<StudentDtoType> {
    return this.transaction(async ({ students, releaseLessons, publish }) => {
      const student = await students.findByIdForArchiving(id);
      if (!student || !canEditStudent(scope, student)) {
        throw StudentErrors.notFound();
      }
      if (student.archivedAt) {
        return toStudentDto(student);
      }

      await releaseLessons(scope, { studentId: id, cancelLessons });
      const archived = { ...student, archivedAt: new Date() };
      await students.update(archived);
      await publish({ type: "student.archived", actorId: scope.actor.userId, studentId: id });
      return toStudentDto(archived);
    });
  }
}
