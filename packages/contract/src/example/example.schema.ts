import { z } from "zod";
import { createPageSchema } from "#src/shared/pagination.schema";
import { textSchema } from "#src/shared/text.schema";

const titleSchema = textSchema.min(1).max(120);

export const createExampleInputSchema = z.object({ title: titleSchema });
export type CreateExampleInputType = z.infer<typeof createExampleInputSchema>;

export const renameExampleInputSchema = z.object({ id: z.uuid(), title: titleSchema });
export type RenameExampleInputType = z.infer<typeof renameExampleInputSchema>;

export const exampleDtoSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  createdAt: z.date(),
});
export type ExampleDtoType = z.infer<typeof exampleDtoSchema>;

export const examplePageSchema = createPageSchema(exampleDtoSchema);
export type ExamplePageType = z.infer<typeof examplePageSchema>;
