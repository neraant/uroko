import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canEditStudent } from "@workspace/contract/student/student.permission";
import type { StudentDtoType } from "@workspace/contract/student/student.schema";
import { toStudentDto } from "#src/module/student/application/mapper/student.mapper";
import type { ArchivePortsType, StudentTransactionType } from "#src/module/student/application/port/student.port";
import { StudentErrors } from "#src/module/student/domain/student.error";

export class RestoreStudentUseCase {
  constructor(private readonly transaction: StudentTransactionType<Pick<ArchivePortsType, "publish">>) {}

  async execute(scope: ScopeType, { id }: { id: string }): Promise<StudentDtoType> {
    return this.transaction(async ({ students, publish }) => {
      const student = await students.findByIdForArchiving(id);
      if (!student || !canEditStudent(scope, student)) {
        throw StudentErrors.notFound();
      }
      if (!student.archivedAt) {
        return toStudentDto(student);
      }

      const restored = { ...student, archivedAt: null };
      await students.update(restored);
      await publish({ type: "student.restored", actorId: scope.actor.userId, studentId: id });
      return toStudentDto(restored);
    });
  }
}
