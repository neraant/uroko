import { type ChargeDtoType, ChargeKind, type UpdateChargeInputType } from "@workspace/contract/billing/charge.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toChargeDto } from "#src/module/billing/application/mapper/charge.mapper";
import type { ChargeRepositoryType, FindOwnStudentType } from "#src/module/billing/application/port/charge.port";
import { requireOwnCharge } from "#src/module/billing/application/require-own-charge";
import { BillingErrors } from "#src/module/billing/domain/billing.error";
import { assertDiscountFits } from "#src/module/billing/domain/charge.entity";

export class UpdateChargeUseCase {
  constructor(
    private readonly charges: ChargeRepositoryType,
    private readonly findOwnStudent: FindOwnStudentType,
  ) {}

  async execute(scope: ScopeType, input: UpdateChargeInputType): Promise<ChargeDtoType> {
    assertDiscountFits(input);
    const charge = await requireOwnCharge({
      scope,
      charge: await this.charges.findById(input.id),
      kind: ChargeKind.Manual,
      findOwnStudent: this.findOwnStudent,
    });

    const updated = { ...charge, ...input };
    if (!(await this.charges.update(updated))) {
      throw BillingErrors.chargeNotFound();
    }
    return toChargeDto(updated);
  }
}
