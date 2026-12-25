import { MAX_MEMBERS_AT_CREATION, updateGroupInputSchema } from "@workspace/contract/group/group.schema";
import { textSchema } from "@workspace/contract/shared/text.schema";
import { z } from "zod";

const priceSchema = updateGroupInputSchema.shape.lessonPrice;

export const groupFormSchema = updateGroupInputSchema.omit({ id: true }).extend({ subject: textSchema.max(120) });
export type GroupFormType = z.infer<typeof groupFormSchema>;

export const createGroupFormSchema = groupFormSchema.extend({
  studentIds: z.array(z.uuid()).max(MAX_MEMBERS_AT_CREATION),
  personalPrices: z.record(z.string(), priceSchema.nullish()),
});
export type CreateGroupFormType = z.infer<typeof createGroupFormSchema>;

export const memberPriceFormSchema = z.object({ lessonPrice: priceSchema.nullable() });
export type MemberPriceFormType = z.infer<typeof memberPriceFormSchema>;

export const addMemberFormSchema = memberPriceFormSchema.extend({ studentId: z.uuid() });
export type AddMemberFormType = z.infer<typeof addMemberFormSchema>;
