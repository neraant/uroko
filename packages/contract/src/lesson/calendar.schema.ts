import { z } from "zod";
import { busySlotDtoSchema } from "#src/lesson/busy-slot.schema";
import { lessonFormatSchema, lessonStatusSchema } from "#src/lesson/lesson.schema";

const MAX_RANGE_DAYS = 62;
const DAY_MS = 86_400_000;

export const calendarInputSchema = z
  .object({
    from: z.coerce.date<Date | string>(),
    to: z.coerce.date<Date | string>(),
    studentId: z.uuid().optional(),
    groupId: z.uuid().optional(),
  })
  .refine(({ from, to }) => to > from && to.getTime() - from.getTime() <= MAX_RANGE_DAYS * DAY_MS, { path: ["to"] });
export type CalendarInputType = z.infer<typeof calendarInputSchema>;

export const calendarLessonDtoSchema = z.object({
  id: z.uuid(),
  startsAt: z.date(),
  endsAt: z.date(),
  format: lessonFormatSchema,
  status: lessonStatusSchema,
  topic: z.string().nullable(),
  /** The student or the group for the tutor, the group or the tutor for a student. */
  name: z.string(),
  isGroup: z.boolean(),
});
export type CalendarLessonDtoType = z.infer<typeof calendarLessonDtoSchema>;

export const calendarDtoSchema = z.object({
  lessons: z.array(calendarLessonDtoSchema),
  /** Always empty for a student. */
  busySlots: z.array(busySlotDtoSchema),
});
export type CalendarDtoType = z.infer<typeof calendarDtoSchema>;
