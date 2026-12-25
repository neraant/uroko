import { z } from "zod";
import { currencySchema } from "#src/shared/currency.schema";
import { localeSchema } from "#src/shared/locale.schema";
import { textSchema } from "#src/shared/text.schema";
import { timeZoneSchema } from "#src/shared/time-zone.schema";

export const LESSON_DURATION_MINUTES = { min: 5, max: 480 } as const;
const MAX_LESSON_PRICE = 1_000_000_000_00;

const profileNameSchema = textSchema.min(1).max(100);

export const profileDtoSchema = z.object({
  name: z.string(),
  image: z.string().nullable(),
  locale: localeSchema.nullable(),
  timeZone: z.string().nullable(),
});
export type ProfileDtoType = z.infer<typeof profileDtoSchema>;

export const profilePreferencesSchema = z.object({ locale: localeSchema, timeZone: timeZoneSchema });
export type ProfilePreferencesType = z.infer<typeof profilePreferencesSchema>;

export const updateProfileInputSchema = profilePreferencesSchema.extend({ name: profileNameSchema }).partial();
export type UpdateProfileInputType = z.infer<typeof updateProfileInputSchema>;

export const teachingSettingsSchema = z.object({
  currency: currencySchema,
  lessonDurationMinutes: z.int().min(LESSON_DURATION_MINUTES.min).max(LESSON_DURATION_MINUTES.max),
  lessonPrice: z.int().min(0).max(MAX_LESSON_PRICE).nullable(),
});
export type TeachingSettingsType = z.infer<typeof teachingSettingsSchema>;

export const teachingSettingsDtoSchema = teachingSettingsSchema.extend({ currency: currencySchema.nullable() });
export type TeachingSettingsDtoType = z.infer<typeof teachingSettingsDtoSchema>;
