import { z } from "zod";
import { currencySchema } from "#src/shared/currency.schema";

export const studentOptionDtoSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  lessonPrice: z.int().nullable(),
  currency: currencySchema,
});
export type StudentOptionDtoType = z.infer<typeof studentOptionDtoSchema>;
