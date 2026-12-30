import { saveLessonMaterialsInputSchema } from "@workspace/contract/lesson/lesson-materials.schema";
import type { z } from "zod";

export const lessonMaterialsFormSchema = saveLessonMaterialsInputSchema.omit({ id: true });
export type LessonMaterialsFormType = z.infer<typeof lessonMaterialsFormSchema>;
