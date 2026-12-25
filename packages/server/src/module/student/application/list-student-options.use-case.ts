import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { StudentOptionDtoType } from "@workspace/contract/student/student-option.schema";
import type { StudentRelationRepositoryType } from "#src/module/student/application/port/student-relation.port";

export class ListStudentOptionsUseCase {
  constructor(private readonly students: Pick<StudentRelationRepositoryType, "listOptions">) {}

  async execute({ workspace }: ScopeType): Promise<StudentOptionDtoType[]> {
    return this.students.listOptions(workspace.userId);
  }
}
