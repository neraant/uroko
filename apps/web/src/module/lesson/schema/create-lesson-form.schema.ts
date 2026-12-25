import { durationMinutesSchema, lessonFormatSchema, lessonPriceSchema } from "@workspace/contract/lesson/lesson.schema";
import { z } from "zod";

const nullableText = z.string().nullable();

export const createLessonFormSchema = z.object({
  audience: nullableText.pipe(z.string()),
  date: nullableText.pipe(z.iso.date()),
  time: nullableText.pipe(z.iso.time({ precision: -1 })),
  durationMinutes: durationMinutesSchema,
  price: z.union([z.number(), z.nan(), z.null()]).pipe(lessonPriceSchema),
  format: lessonFormatSchema,
});
export type CreateLessonFormType = z.input<typeof createLessonFormSchema>;
