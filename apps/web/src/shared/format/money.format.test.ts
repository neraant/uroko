import { expect, test } from "vitest";
import { formatMoney } from "@workspace/contract/shared/money.format";

const normalizeSpaces = (text: string) => text.replaceAll(/\s/g, " ");

test.each([
  [150_000, "RUB", "ru", "1 500 ₽"],
  [150_050, "RUB", "ru", "1 500,50 ₽"],
  [150_050, "USD", "en", "$1,500.50"],
  [-2500, "EUR", "ru", "-25 €"],
  [150_050, "UZS", "en", "UZS 1,500.50"],
] as const)("%i minor units of %s in %s is %s", (amount, currency, locale, text) => {
  expect(normalizeSpaces(formatMoney(amount, currency, locale))).toBe(text);
});
