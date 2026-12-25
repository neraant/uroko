import { teachingSettingsSchema } from "@workspace/contract/profile/profile.schema";
import { z } from "zod";

const { lessonDurationMinutes } = teachingSettingsSchema.shape;

export const teachingFormSchema = teachingSettingsSchema.extend({
  lessonDurationMinutes: z
    .string()
    .trim()
    .min(1)
    .refine((text) => lessonDurationMinutes.safeParse(Number(text)).success),
});
export type TeachingFormType = z.infer<typeof teachingFormSchema>;
