import { z } from "zod";

export const LessonFormat = { Uroko: "uroko", Meet: "meet", InPerson: "in_person" } as const;
export const lessonFormatSchema = z.enum(LessonFormat);
export type LessonFormatType = z.infer<typeof lessonFormatSchema>;

export const LessonStatus = { Scheduled: "scheduled", Completed: "completed", Cancelled: "cancelled" } as const;
export const lessonStatusSchema = z.enum(LessonStatus);
export type LessonStatusType = z.infer<typeof lessonStatusSchema>;
