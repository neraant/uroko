import { ChargeKind, type DeleteChargeInputType } from "@workspace/contract/billing/charge.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ChargeRepositoryType, FindStudentType } from "#src/module/billing/application/port/charge.port";
import { requireOwnCharge } from "#src/module/billing/application/require-own-charge";

export class DeleteChargeUseCase {
  constructor(
    private readonly charges: ChargeRepositoryType,
    private readonly findStudent: FindStudentType,
  ) {}

  async execute(scope: ScopeType, { id }: DeleteChargeInputType): Promise<void> {
    const charge = await this.charges.findById(id);
    await requireOwnCharge({ scope, charge, kind: ChargeKind.Manual, findStudent: this.findStudent });
    await this.charges.delete(id);
  }
}
