import { z } from "zod";

function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

// `Intl` also accepts offsets like +03:00, but those know nothing about daylight saving time.
export const timeZoneSchema = z
  .string()
  .max(64)
  .regex(/^[a-z]/i)
  .refine(isTimeZone);
