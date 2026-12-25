import { z } from "zod";
import { currencySchema } from "#src/shared/currency.schema";

export const groupOptionDtoSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  lessonPrice: z.int(),
  currency: currencySchema,
});
export type GroupOptionDtoType = z.infer<typeof groupOptionDtoSchema>;
