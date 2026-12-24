import { z } from "zod";

// Postgres rejects the NUL character in `text`.
export const textSchema = z
  .string()
  .trim()
  .refine((value) => !value.includes("\0"));
