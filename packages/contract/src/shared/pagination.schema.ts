import { z } from "zod";

export const paginationInputSchema = z.object({
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number<number | string>().int().min(1).max(100).default(20),
});
export type PaginationInputType = z.infer<typeof paginationInputSchema>;

export const createPageSchema = <T extends z.ZodType>(item: T) =>
  z.object({ items: z.array(item), nextCursor: z.string().nullable() });
