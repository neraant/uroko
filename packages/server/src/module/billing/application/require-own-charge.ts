import type { ChargeDtoType } from "@workspace/contract/billing/charge.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { FindOwnStudentType } from "#src/module/billing/application/port/charge.port";
import { BillingErrors } from "#src/module/billing/domain/billing.error";
import type { ChargeType } from "#src/module/billing/domain/charge.entity";

type OwnChargeQueryType = {
  scope: ScopeType;
  charge: ChargeType | null;
  kind: ChargeDtoType["kind"];
  findOwnStudent: FindOwnStudentType;
};

export async function requireOwnCharge({
  scope,
  charge,
  kind,
  findOwnStudent,
}: OwnChargeQueryType): Promise<ChargeType> {
  if (charge?.kind !== kind || !(await findOwnStudent(scope, charge.studentId))) {
    throw BillingErrors.chargeNotFound();
  }
  return charge;
}
