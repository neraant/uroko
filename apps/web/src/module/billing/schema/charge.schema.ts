import { createChargeInputSchema, setLessonDiscountInputSchema } from "@workspace/contract/billing/charge.schema";
import type { z } from "zod";

const discount = createChargeInputSchema.shape.discount.nullable();

export const chargeFormSchema = createChargeInputSchema.omit({ studentId: true }).extend({ discount });
export type ChargeFormType = z.infer<typeof chargeFormSchema>;

export const chargeDiscountFormSchema = setLessonDiscountInputSchema.extend({ discount });
export type ChargeDiscountFormType = z.infer<typeof chargeDiscountFormSchema>;
