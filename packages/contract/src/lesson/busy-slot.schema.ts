import { z } from "zod";
import { textSchema } from "#src/shared/text.schema";

const busySlotFieldsSchema = z.object({
  title: textSchema.max(120).nullable(),
  startsAt: z.coerce.date<Date | string>(),
  endsAt: z.coerce.date<Date | string>(),
});

const isOrdered = ({ startsAt, endsAt }: { startsAt: Date; endsAt: Date }) => endsAt > startsAt;
const END_ISSUE = { path: ["endsAt"] };

export const createBusySlotInputSchema = busySlotFieldsSchema.refine(isOrdered, END_ISSUE);
export type CreateBusySlotInputType = z.infer<typeof createBusySlotInputSchema>;

export const updateBusySlotInputSchema = busySlotFieldsSchema.extend({ id: z.uuid() }).refine(isOrdered, END_ISSUE);
export type UpdateBusySlotInputType = z.infer<typeof updateBusySlotInputSchema>;

export const deleteBusySlotInputSchema = z.object({ id: z.uuid() });
export type DeleteBusySlotInputType = z.infer<typeof deleteBusySlotInputSchema>;

export const busySlotDtoSchema = z.object({
  id: z.uuid(),
  title: z.string().nullable(),
  startsAt: z.date(),
  endsAt: z.date(),
});
export type BusySlotDtoType = z.infer<typeof busySlotDtoSchema>;
