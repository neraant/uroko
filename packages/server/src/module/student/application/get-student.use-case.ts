import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canEditStudent } from "@workspace/contract/student/student.permission";
import type { StudentDtoType } from "@workspace/contract/student/student.schema";
import { toStudentDto } from "#src/module/student/application/mapper/student.mapper";
import type { StudentRepositoryType } from "#src/module/student/application/port/student.port";
import { StudentErrors } from "#src/module/student/domain/student.error";

export class GetStudentUseCase {
  constructor(private readonly students: StudentRepositoryType) {}

  async execute(scope: ScopeType, { id }: { id: string }): Promise<StudentDtoType> {
    const student = await this.students.findById(id);
    if (!student || !canEditStudent(scope, student)) {
      throw StudentErrors.notFound();
    }
    return toStudentDto(student);
  }
}
