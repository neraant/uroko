import { z } from "zod";
import { fileDtoSchema } from "#src/file/file.schema";
import { textSchema } from "#src/shared/text.schema";

export const LESSON_FILES_MAX = 20;

export const lessonMaterialsDtoSchema = z.object({
  isTutor: z.boolean(),
  topic: z.string().nullable(),
  plan: z.string().nullable(),
  files: z.array(fileDtoSchema),
});
export type LessonMaterialsDtoType = z.infer<typeof lessonMaterialsDtoSchema>;

export const saveLessonMaterialsInputSchema = z.object({
  id: z.uuid(),
  topic: textSchema.max(200),
  plan: textSchema.max(10_000),
  fileIds: z.array(z.uuid()).max(LESSON_FILES_MAX),
});
export type SaveLessonMaterialsInputType = z.infer<typeof saveLessonMaterialsInputSchema>;
