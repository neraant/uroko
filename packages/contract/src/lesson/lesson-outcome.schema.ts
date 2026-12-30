import { z } from "zod";
import { lessonStatusSchema } from "#src/lesson/lesson.schema";
import { textSchema } from "#src/shared/text.schema";

export const SUMMARY_MAX_LENGTH = 5000;

export const correctLessonStatusInputSchema = z.object({
  id: z.uuid(),
  status: lessonStatusSchema.extract(["Completed", "Cancelled"]),
});
export type CorrectLessonStatusInputType = z.infer<typeof correctLessonStatusInputSchema>;

export const markAttendanceInputSchema = z
  .object({
    id: z.uuid(),
    studentId: z.uuid(),
    isPresent: z.boolean(),
    isCharged: z.boolean(),
  })
  .refine(({ isPresent, isCharged }) => isCharged || !isPresent, { path: ["isCharged"] });
export type MarkAttendanceInputType = z.infer<typeof markAttendanceInputSchema>;

export const saveLessonSummaryInputSchema = z.object({
  id: z.uuid(),
  summary: textSchema.max(SUMMARY_MAX_LENGTH).nullable(),
});
export type SaveLessonSummaryInputType = z.infer<typeof saveLessonSummaryInputSchema>;
