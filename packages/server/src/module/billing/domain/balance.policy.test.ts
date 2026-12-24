import { describe, expect, it } from "vitest";
import { type BalanceChargeType, coverCharges, getBalance } from "#src/module/billing/domain/balance.policy";

const charge = (id: string, day: number, amount: number, discount = 0): BalanceChargeType => ({
  id,
  amount,
  discount,
  chargedAt: new Date(Date.UTC(2026, 0, day)),
  createdAt: new Date(Date.UTC(2026, 0, day)),
});

const cover = (charges: BalanceChargeType[], payments: number[]) =>
  coverCharges(
    charges,
    payments.map((amount) => ({ amount })),
  ).map(({ id, due, covered, state }) => ({ id, due, covered, state }));

describe("getBalance", () => {
  it.each([
    ["a debt", [charge("a", 1, 2500), charge("b", 2, 2500)], [3000], -2000],
    ["a prepayment", [charge("a", 1, 2500)], [3000, 1000], 1500],
    ["nothing owed", [charge("a", 1, 2500, 500)], [2000], 0],
    ["nothing recorded", [], [], 0],
  ])("is payments minus charges after discounts: %s", (_name, charges, payments, balance) => {
    expect(
      getBalance(
        charges,
        payments.map((amount) => ({ amount })),
      ),
    ).toBe(balance);
  });
});

describe("coverCharges", () => {
  it("covers the oldest charges first, whatever order they were entered in", () => {
    const charges = [charge("march", 20, 2500), charge("january", 1, 2500), charge("february", 10, 2500)];

    expect(cover(charges, [2000, 2000])).toEqual([
      { id: "january", due: 2500, covered: 2500, state: "paid" },
      { id: "february", due: 2500, covered: 1500, state: "partly_paid" },
      { id: "march", due: 2500, covered: 0, state: "unpaid" },
    ]);
  });

  it("asks only for the amount after the discount", () => {
    expect(cover([charge("a", 1, 2500, 500), charge("b", 2, 1000)], [2500])).toEqual([
      { id: "a", due: 2000, covered: 2000, state: "paid" },
      { id: "b", due: 1000, covered: 500, state: "partly_paid" },
    ]);
  });

  it("shows a free charge as paid even while older charges are not", () => {
    expect(cover([charge("a", 1, 2500), charge("free", 2, 1000, 1000)], [])).toEqual([
      { id: "a", due: 2500, covered: 0, state: "unpaid" },
      { id: "free", due: 0, covered: 0, state: "paid" },
    ]);
  });

  it("covers charges of the same moment in the order they were created", () => {
    const first = { ...charge("z", 5, 1000), createdAt: new Date("2026-01-05T10:00:00Z") };
    const second = { ...charge("a", 5, 1000), createdAt: new Date("2026-01-05T11:00:00Z") };

    expect(cover([second, first], [1000]).map(({ id, state }) => [id, state])).toEqual([
      ["z", "paid"],
      ["a", "unpaid"],
    ]);
  });
});
