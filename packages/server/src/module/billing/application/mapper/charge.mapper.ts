import type { ChargeDtoType } from "@workspace/contract/billing/charge.schema";
import type { ChargeType } from "#src/module/billing/domain/charge.entity";

export const toChargeDto = ({ studentId: _studentId, ...charge }: ChargeType): ChargeDtoType => charge;
