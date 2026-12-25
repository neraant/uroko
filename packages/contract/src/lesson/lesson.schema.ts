import { z } from "zod";

export const MAX_CALL_STUDENTS = 9;

export const LessonFormat = { Uroko: "uroko", Meet: "meet", InPerson: "in_person" } as const;
export const lessonFormatSchema = z.enum(LessonFormat);
export type LessonFormatType = z.infer<typeof lessonFormatSchema>;

export const LessonStatus = { Scheduled: "scheduled", Completed: "completed", Cancelled: "cancelled" } as const;
export const lessonStatusSchema = z.enum(LessonStatus);
export type LessonStatusType = z.infer<typeof lessonStatusSchema>;

const durationMinutesSchema = z.coerce.number<number | string>().int().min(5).max(720);

export const findOverlapsInputSchema = z.object({
  startsAt: z.coerce.date<Date | string>(),
  durationMinutes: durationMinutesSchema,
});
export type FindOverlapsInputType = z.infer<typeof findOverlapsInputSchema>;

export const overlapDtoSchema = z.object({
  kind: z.enum(["lesson", "busy"]),
  id: z.uuid(),
  title: z.string().nullable(),
  startsAt: z.date(),
  endsAt: z.date(),
});
export type OverlapDtoType = z.infer<typeof overlapDtoSchema>;
