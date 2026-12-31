import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canEditStudent } from "@workspace/contract/student/student.permission";
import type { StudentDtoType, UpdateStudentInputType } from "@workspace/contract/student/student.schema";
import { toStudentDto } from "#src/module/student/application/mapper/student.mapper";
import type { AccountPortType, StudentTransactionType } from "#src/module/student/application/port/student.port";
import { StudentErrors } from "#src/module/student/domain/student.error";

export class UpdateStudentUseCase {
  constructor(private readonly transaction: StudentTransactionType<{ accounts: AccountPortType }>) {}

  async execute(scope: ScopeType, { id, ...changes }: UpdateStudentInputType): Promise<StudentDtoType> {
    return this.transaction(async ({ students, accounts }) => {
      const student = await students.findByIdForUpdate(id);
      if (!student || !canEditStudent(scope, student)) {
        throw StudentErrors.notFound();
      }

      const isNewCurrency = changes.currency !== undefined && changes.currency !== student.currency;
      if (isNewCurrency && (await accounts.hasRecords(id))) {
        throw StudentErrors.currencyLocked();
      }

      const updated = { ...student, ...changes };
      await students.update(updated);
      return toStudentDto(updated);
    });
  }
}
