import { type ChargeDtoType, ChargeKind, type UpdateChargeInputType } from "@workspace/contract/billing/charge.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toChargeDto } from "#src/module/billing/application/mapper/charge.mapper";
import type { ChargeRepositoryType, FindStudentType } from "#src/module/billing/application/port/charge.port";
import { requireOwnCharge } from "#src/module/billing/application/require-own-charge";
import { assertDiscountFits } from "#src/module/billing/domain/charge.entity";

export class UpdateChargeUseCase {
  constructor(
    private readonly charges: ChargeRepositoryType,
    private readonly findStudent: FindStudentType,
  ) {}

  async execute(scope: ScopeType, input: UpdateChargeInputType): Promise<ChargeDtoType> {
    assertDiscountFits(input);
    const charge = await requireOwnCharge({
      scope,
      charge: await this.charges.findById(input.id),
      kind: ChargeKind.Manual,
      findStudent: this.findStudent,
    });

    const updated = { ...charge, ...input };
    await this.charges.update(updated);
    return toChargeDto(updated);
  }
}
