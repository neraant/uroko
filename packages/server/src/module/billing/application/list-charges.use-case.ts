import type { ChargeDtoType, ListChargesInputType } from "@workspace/contract/billing/charge.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toChargeDto } from "#src/module/billing/application/mapper/charge.mapper";
import type { ChargeRepositoryType, FindOwnStudentType } from "#src/module/billing/application/port/charge.port";
import { BillingErrors } from "#src/module/billing/domain/billing.error";

export class ListChargesUseCase {
  constructor(
    private readonly charges: ChargeRepositoryType,
    private readonly findOwnStudent: FindOwnStudentType,
  ) {}

  async execute(scope: ScopeType, { studentId }: ListChargesInputType): Promise<ChargeDtoType[]> {
    if (!(await this.findOwnStudent(scope, studentId))) {
      throw BillingErrors.studentNotFound();
    }
    return (await this.charges.listByStudent(studentId)).map(toChargeDto);
  }
}
