import { formatMoneyInput, parseMoney } from "@workspace/design-system/lib/money";
import { describe, expect, it } from "vitest";

describe("parseMoney", () => {
  it.each([
    ["25", 2500],
    ["25.5", 2550],
    ["25,50", 2550],
    ["25,", 2500],
    ["1 500,05", 150_005],
    ["1\u00a0500", 150_000],
    ["0", 0],
    ["19.99", 1999],
  ])("reads %j as %i minor units", (text, expected) => {
    expect(parseMoney(text)).toBe(expected);
  });

  it("reads an empty field as no amount, not as zero", () => {
    expect(parseMoney(" ")).toBeNull();
  });

  it.each(["1,500", "1.500", "-5", "25.505", "1,500.50", "25 50", "ten"])("does not guess what %j means", (text) => {
    expect(parseMoney(text)).toBeNaN();
  });

  it.each(["en", "ru"] as const)("reads back what formatMoneyInput shows in %s", (locale) => {
    for (const amount of [0, 5, 2500, 2550, 123_456_789]) {
      expect(parseMoney(formatMoneyInput(amount, locale))).toBe(amount);
    }
  });
});
