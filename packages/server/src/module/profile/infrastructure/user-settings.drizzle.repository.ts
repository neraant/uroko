import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DbClientType } from "@workspace/database/client";
import { profileTable, tutorSettingsTable } from "@workspace/database/schema/profile.schema";
import { eq } from "drizzle-orm";
import type {
  TutorDefaultsType,
  UserPreferencesType,
  UserSettingsRepositoryType,
} from "#src/module/profile/application/port/user-settings.port";

export class UserSettingsDrizzleRepository implements UserSettingsRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async findPreferences(userId: string): Promise<UserPreferencesType | null> {
    const { locale, timeZone } = profileTable;
    const [profile] = await this.db
      .select({ locale, timeZone })
      .from(profileTable)
      .where(eq(profileTable.userId, userId));
    return profile ?? null;
  }

  async findTutorDefaults(tutorId: string): Promise<TutorDefaultsType | null> {
    const { currency, lessonDurationMinutes, lessonPrice } = tutorSettingsTable;
    const [settings] = await this.db
      .select({ currency, lessonDurationMinutes, lessonPrice })
      .from(tutorSettingsTable)
      .where(eq(tutorSettingsTable.userId, tutorId));
    return settings ? { ...settings, currency: currencySchema.parse(settings.currency) } : null;
  }
}
