import { z } from "zod";

export const MINOR_UNIT_DIGITS = 2;

export const currencySchema = z.enum([
  "RUB",
  "USD",
  "EUR",
  "GBP",
  "BYN",
  "KZT",
  "UAH",
  "UZS",
  "KGS",
  "GEL",
  "AMD",
  "AZN",
  "MDL",
  "PLN",
  "TRY",
]);
export type CurrencyType = z.infer<typeof currencySchema>;
