import { z } from "zod";
import { currencySchema } from "#src/shared/currency.schema";
import { textSchema } from "#src/shared/text.schema";

const MAX_AMOUNT = 1_000_000_000;

export const ChargeKind = { Lesson: "lesson", Manual: "manual", Package: "package" } as const;
export const chargeKindSchema = z.enum(ChargeKind);

const discountSchema = z.int().min(0).max(MAX_AMOUNT);

const manualChargeFieldsSchema = z.object({
  description: textSchema.min(1).max(200),
  amount: z.int().min(1).max(MAX_AMOUNT),
  discount: discountSchema,
});

export const listChargesInputSchema = z.object({ studentId: z.uuid() });
export type ListChargesInputType = z.infer<typeof listChargesInputSchema>;

export const createChargeInputSchema = manualChargeFieldsSchema.extend({ studentId: z.uuid() });
export type CreateChargeInputType = z.infer<typeof createChargeInputSchema>;

export const updateChargeInputSchema = manualChargeFieldsSchema.extend({ id: z.uuid() });
export type UpdateChargeInputType = z.infer<typeof updateChargeInputSchema>;

export const setLessonDiscountInputSchema = z.object({ id: z.uuid(), discount: discountSchema });
export type SetLessonDiscountInputType = z.infer<typeof setLessonDiscountInputSchema>;

export const deleteChargeInputSchema = z.object({ id: z.uuid() });
export type DeleteChargeInputType = z.infer<typeof deleteChargeInputSchema>;

export const chargeDtoSchema = z.object({
  id: z.uuid(),
  kind: chargeKindSchema,
  lessonId: z.uuid().nullable(),
  description: z.string().nullable(),
  amount: z.int(),
  discount: z.int(),
  currency: currencySchema,
  chargedAt: z.date(),
});
export type ChargeDtoType = z.infer<typeof chargeDtoSchema>;
