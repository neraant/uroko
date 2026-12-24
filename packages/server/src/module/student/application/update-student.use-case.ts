import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canEditStudent } from "@workspace/contract/student/student.permission";
import type { StudentDtoType, UpdateStudentInputType } from "@workspace/contract/student/student.schema";
import { toStudentDto } from "#src/module/student/application/mapper/student.mapper";
import type { BillingPortType, StudentTransactionType } from "#src/module/student/application/port/student.port";
import { StudentErrors } from "#src/module/student/domain/student.error";

export class UpdateStudentUseCase {
  constructor(
    private readonly transaction: StudentTransactionType,
    private readonly billing: BillingPortType,
  ) {}

  async execute(scope: ScopeType, { id, ...changes }: UpdateStudentInputType): Promise<StudentDtoType> {
    return this.transaction(async ({ students }) => {
      const student = await students.findByIdForUpdate(id);
      if (!student || !canEditStudent(scope, student)) {
        throw StudentErrors.notFound();
      }

      const updated = { ...student, ...changes };
      if (updated.currency !== student.currency && (await this.billing.hasRecords(id))) {
        throw StudentErrors.currencyLocked();
      }
      await students.update(updated);
      return toStudentDto(updated);
    });
  }
}
