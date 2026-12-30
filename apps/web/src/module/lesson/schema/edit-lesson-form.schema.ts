import { ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import {
  durationMinutesSchema,
  lessonFormatSchema,
  lessonPriceSchema,
  lessonReasonSchema,
} from "@workspace/contract/lesson/lesson.schema";
import { z } from "zod";

export const editLessonFormSchema = z.object({
  durationMinutes: durationMinutesSchema,
  price: z.union([z.number(), z.nan(), z.null()]).pipe(lessonPriceSchema),
  format: lessonFormatSchema,
  topic: z.string(),
  scope: z.enum(ChangeScope),
  reason: lessonReasonSchema,
});
export type EditLessonFormType = z.input<typeof editLessonFormSchema>;
