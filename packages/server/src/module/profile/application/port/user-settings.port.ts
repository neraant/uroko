import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { LocaleType } from "@workspace/contract/shared/locale.schema";

export type UserPreferencesType = { locale: LocaleType; timeZone: string | null };

export type TutorDefaultsType = {
  currency: CurrencyType;
  lessonDurationMinutes: number;
  lessonPrice: number | null;
};

export type UserSettingsRepositoryType = {
  findPreferences(userId: string): Promise<UserPreferencesType | null>;
  findTutorDefaults(tutorId: string): Promise<TutorDefaultsType | null>;
};
