import { z } from "zod";
import { currencySchema } from "#src/shared/currency.schema";
import { createPageSchema } from "#src/shared/pagination.schema";
import { textSchema } from "#src/shared/text.schema";

export const MAX_MEMBERS_AT_CREATION = 100;

const priceSchema = z.int().min(0).max(1_000_000_000);

const groupFieldsSchema = z.object({
  name: textSchema.min(1).max(120),
  subject: textSchema.min(1).max(120).nullable(),
  lessonPrice: priceSchema,
  currency: currencySchema,
});

const memberInputSchema = z.object({ studentId: z.uuid(), lessonPrice: priceSchema.nullable() });
export type GroupMemberInputType = z.infer<typeof memberInputSchema>;

export const createGroupInputSchema = groupFieldsSchema.extend({
  members: z
    .array(memberInputSchema)
    .max(MAX_MEMBERS_AT_CREATION)
    .refine((members) => new Set(members.map(({ studentId }) => studentId)).size === members.length),
});
export type CreateGroupInputType = z.infer<typeof createGroupInputSchema>;

export const updateGroupInputSchema = groupFieldsSchema.extend({ id: z.uuid() });
export type UpdateGroupInputType = z.infer<typeof updateGroupInputSchema>;

export const groupMemberInputSchema = memberInputSchema.extend({ id: z.uuid() });
export type GroupMemberChangeInputType = z.infer<typeof groupMemberInputSchema>;

export const removeGroupMemberInputSchema = groupMemberInputSchema.pick({ id: true, studentId: true });
export type RemoveGroupMemberInputType = z.infer<typeof removeGroupMemberInputSchema>;

export const groupIdInputSchema = groupMemberInputSchema.pick({ id: true });
export type GroupIdInputType = z.infer<typeof groupIdInputSchema>;

export const createdGroupSchema = z.object({ id: z.uuid() });
export type CreatedGroupType = z.infer<typeof createdGroupSchema>;

const groupSummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  subject: z.string().nullable(),
  lessonPrice: z.int(),
  currency: currencySchema,
  createdAt: z.date(),
});

export const groupListItemSchema = groupSummarySchema.extend({ memberCount: z.int() });
export type GroupListItemType = z.infer<typeof groupListItemSchema>;

export const groupPageSchema = createPageSchema(groupListItemSchema);
export type GroupPageType = z.infer<typeof groupPageSchema>;

const groupMemberDtoSchema = z.object({
  studentId: z.uuid(),
  name: z.string(),
  currency: currencySchema,
  isArchived: z.boolean(),
  personalPrice: z.int().nullable(),
});
export type GroupMemberDtoType = z.infer<typeof groupMemberDtoSchema>;

export const groupDtoSchema = groupSummarySchema.extend({ members: z.array(groupMemberDtoSchema) });
export type GroupDtoType = z.infer<typeof groupDtoSchema>;
