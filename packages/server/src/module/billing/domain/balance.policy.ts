export type BalanceChargeType = {
  id: string;
  amount: number;
  discount: number;
  chargedAt: Date;
  createdAt: Date;
};

type BalancePaymentType = { amount: number };

type CoverageType = {
  due: number;
  covered: number;
  state: "paid" | "partly_paid" | "unpaid";
};

const getDue = ({ amount, discount }: Pick<BalanceChargeType, "amount" | "discount">): number => amount - discount;

const sum = (amounts: number[]): number => amounts.reduce((total, amount) => total + amount, 0);

export const getBalance = (
  charges: Pick<BalanceChargeType, "amount" | "discount">[],
  payments: BalancePaymentType[],
): number => sum(payments.map(({ amount }) => amount)) - sum(charges.map(getDue));

export function coverCharges<T extends BalanceChargeType>(
  charges: T[],
  payments: BalancePaymentType[],
): (T & CoverageType)[] {
  let left = sum(payments.map(({ amount }) => amount));

  return charges.toSorted(compareAge).map((charge) => {
    const due = getDue(charge);
    const covered = Math.min(due, left);
    left -= covered;
    return { ...charge, due, covered, state: getState(due, covered) };
  });
}

function getState(due: number, covered: number): CoverageType["state"] {
  if (covered === due) {
    return "paid";
  }
  return covered > 0 ? "partly_paid" : "unpaid";
}

const compareAge = (a: BalanceChargeType, b: BalanceChargeType): number =>
  a.chargedAt.getTime() - b.chargedAt.getTime() ||
  a.createdAt.getTime() - b.createdAt.getTime() ||
  (a.id < b.id ? -1 : 1);
