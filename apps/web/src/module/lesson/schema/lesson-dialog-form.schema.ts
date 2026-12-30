import { ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import { durationMinutesSchema, lessonReasonSchema } from "@workspace/contract/lesson/lesson.schema";
import { z } from "zod";

export const cancelLessonFormSchema = z.object({
  scope: z.enum(ChangeScope),
  reason: lessonReasonSchema,
  isCharged: z.boolean(),
});
export type CancelLessonFormType = z.infer<typeof cancelLessonFormSchema>;

export const moveLessonFormSchema = z.object({
  scope: z.enum(ChangeScope),
  reason: lessonReasonSchema,
  date: z.string().nullable().pipe(z.iso.date()),
  time: z
    .string()
    .nullable()
    .pipe(z.iso.time({ precision: -1 })),
  durationMinutes: durationMinutesSchema,
});
export type MoveLessonFormType = z.input<typeof moveLessonFormSchema>;
