import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { LocaleType } from "@workspace/contract/shared/locale.schema";

export type UserPreferencesType = { locale: LocaleType; timeZone: string | null };

export type TutorDefaultsType = {
  currency: CurrencyType;
  lessonDurationMinutes: number;
  lessonPrice: number | null;
};

export type UserSettingsRepositoryType = {
  /** `null` before the first sign-in, and the time zone can be empty after it too. */
  findPreferences(userId: string): Promise<UserPreferencesType | null>;
  /** `null` until the tutor saves the teaching settings. */
  findTutorDefaults(tutorId: string): Promise<TutorDefaultsType | null>;
};
