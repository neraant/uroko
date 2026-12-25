import { z } from "zod";
import { currencySchema } from "#src/shared/currency.schema";

export const groupOptionDtoSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  lessonPrice: z.int(),
  currency: currencySchema,
  studentIds: z.array(z.uuid()),
});
export type GroupOptionDtoType = z.infer<typeof groupOptionDtoSchema>;
