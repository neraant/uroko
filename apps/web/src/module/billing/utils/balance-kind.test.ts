import { expect, it } from "vitest";
import { getBalanceKind } from "@/module/billing/utils/balance-kind";

it("calls a negative balance a debt, a positive one a prepayment, and zero settled", () => {
  expect([-1, 1, 0].map(getBalanceKind)).toEqual(["debt", "prepayment", "settled"]);
});
