import { ChargeState, type ChargeStateType } from "@workspace/contract/billing/account.schema";

export type BalanceChargeType = {
  id: string;
  amount: number;
  discount: number;
  chargedAt: Date;
  createdAt: Date;
};

type CoverageType = {
  due: number;
  covered: number;
  state: ChargeStateType;
};

const getDue = ({ amount, discount }: Pick<BalanceChargeType, "amount" | "discount">): number => amount - discount;

export const getBalance = (charges: Pick<BalanceChargeType, "amount" | "discount">[], paid: number): number =>
  charges.reduce((balance, charge) => balance - getDue(charge), paid);

export function coverCharges<T extends BalanceChargeType>(charges: T[], paid: number): (T & CoverageType)[] {
  let left = paid;

  return charges.toSorted(compareAge).map((charge) => {
    const due = getDue(charge);
    const covered = Math.min(due, left);
    left -= covered;
    return { ...charge, due, covered, state: getState(due, covered) };
  });
}

function getState(due: number, covered: number): ChargeStateType {
  if (covered === due) {
    return ChargeState.Paid;
  }
  return covered > 0 ? ChargeState.PartlyPaid : ChargeState.Unpaid;
}

const compareAge = (a: BalanceChargeType, b: BalanceChargeType): number =>
  a.chargedAt.getTime() - b.chargedAt.getTime() ||
  a.createdAt.getTime() - b.createdAt.getTime() ||
  (a.id < b.id ? -1 : 1);
