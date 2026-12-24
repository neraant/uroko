import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toStudentRelation } from "#src/module/student/application/mapper/student.mapper";
import type { StudentRepositoryType } from "#src/module/student/application/port/student.port";
import type { StudentRelationType } from "#src/module/student/domain/student.entity";

export class FindRelationsQuery {
  constructor(private readonly students: StudentRepositoryType) {}

  async findOne({ workspace }: ScopeType, studentId: string): Promise<StudentRelationType | null> {
    const student = await this.students.findById(studentId);
    if (!student) {
      return null;
    }
    const partyId = workspace.role === UserRole.Student ? student.userId : student.tutorId;
    return partyId === workspace.userId ? toStudentRelation(student) : null;
  }

  async listByUser(userId: string): Promise<StudentRelationType[]> {
    return (await this.students.listByUser(userId)).map(toStudentRelation);
  }
}
