import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { StudentRepositoryType } from "#src/module/student/application/port/student.port";

export class ListSubjectsUseCase {
  constructor(private readonly students: StudentRepositoryType) {}

  async execute({ workspace }: ScopeType): Promise<string[]> {
    return this.students.listSubjects(workspace.userId);
  }
}
