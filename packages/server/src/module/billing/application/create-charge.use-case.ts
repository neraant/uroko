import { randomUUID } from "node:crypto";
import { type ChargeDtoType, ChargeKind, type CreateChargeInputType } from "@workspace/contract/billing/charge.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toChargeDto } from "#src/module/billing/application/mapper/charge.mapper";
import type { ChargeRepositoryType, FindOwnStudentType } from "#src/module/billing/application/port/charge.port";
import { BillingErrors } from "#src/module/billing/domain/billing.error";
import { assertDiscountFits, type ChargeType } from "#src/module/billing/domain/charge.entity";

export class CreateChargeUseCase {
  constructor(
    private readonly charges: ChargeRepositoryType,
    private readonly findOwnStudent: FindOwnStudentType,
  ) {}

  async execute(scope: ScopeType, input: CreateChargeInputType): Promise<ChargeDtoType> {
    assertDiscountFits(input);
    const student = await this.findOwnStudent(scope, input.studentId);
    if (!student) {
      throw BillingErrors.studentNotFound();
    }

    const charge: ChargeType = {
      ...input,
      id: randomUUID(),
      kind: ChargeKind.Manual,
      lessonId: null,
      currency: student.currency,
      chargedAt: new Date(),
    };
    await this.charges.insert(charge);
    return toChargeDto(charge);
  }
}
