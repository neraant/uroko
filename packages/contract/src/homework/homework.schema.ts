import { z } from "zod";
import { createPageSchema, paginationInputSchema } from "#src/shared/pagination.schema";
import { textSchema } from "#src/shared/text.schema";

export const HOMEWORK_LINKS_MAX = 20;

export const HomeworkView = { Assigned: "assigned", Draft: "draft", Template: "template" } as const;
export const homeworkViewSchema = z.enum(HomeworkView);
export type HomeworkViewType = z.infer<typeof homeworkViewSchema>;

export const HomeworkWorkStatus = {
  Assigned: "assigned",
  Submitted: "submitted",
  NeedsChanges: "needs_changes",
  Accepted: "accepted",
} as const;
export const homeworkWorkStatusSchema = z.enum(HomeworkWorkStatus);
export type HomeworkWorkStatusType = z.infer<typeof homeworkWorkStatusSchema>;

const homeworkContentSchema = z.object({
  title: textSchema.min(1).max(200),
  description: textSchema.max(10_000),
  links: z.array(z.url({ protocol: /^https?$/ }).max(2000)).max(HOMEWORK_LINKS_MAX),
  dueAt: z.date().nullable(),
});

export const createHomeworkInputSchema = homeworkContentSchema;
export type CreateHomeworkInputType = z.infer<typeof createHomeworkInputSchema>;

export const updateHomeworkInputSchema = homeworkContentSchema.extend({ id: z.uuid() });
export type UpdateHomeworkInputType = z.infer<typeof updateHomeworkInputSchema>;

export const homeworkIdInputSchema = z.object({ id: z.uuid() });
export type HomeworkIdInputType = z.infer<typeof homeworkIdInputSchema>;

export const listHomeworkInputSchema = paginationInputSchema.extend({ view: homeworkViewSchema });
export type ListHomeworkInputType = z.infer<typeof listHomeworkInputSchema>;

export const homeworkDtoSchema = z.object({
  id: z.uuid(),
  view: homeworkViewSchema,
  title: z.string(),
  description: z.string(),
  links: z.array(z.string()),
  dueAt: z.date().nullable(),
  assignedAt: z.date().nullable(),
  changedAt: z.date().nullable(),
  createdAt: z.date(),
});
export type HomeworkDtoType = z.infer<typeof homeworkDtoSchema>;

export const homeworkListItemSchema = homeworkDtoSchema
  .pick({ id: true, title: true, dueAt: true, assignedAt: true, createdAt: true })
  .extend({ workCounts: z.record(homeworkWorkStatusSchema, z.number().int()) });
export type HomeworkListItemType = z.infer<typeof homeworkListItemSchema>;

export const homeworkPageSchema = createPageSchema(homeworkListItemSchema);
export type HomeworkPageType = z.infer<typeof homeworkPageSchema>;
