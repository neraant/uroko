import {
  type ProfileDtoType,
  type ProfilePreferencesType,
  type TeachingSettingsType,
  type UpdateProfileInputType,
} from "@workspace/contract/profile/profile.schema";
import { Locale } from "@workspace/contract/shared/locale.schema";
import type { DatabaseType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { profileTable, tutorSettingsTable } from "@workspace/database/schema/profile.schema";
import { eq, isNull } from "drizzle-orm";
import type { ProfileRepositoryType } from "#src/module/profile/application/port/profile.port";

export class ProfileDrizzleRepository implements ProfileRepositoryType {
  constructor(private readonly db: DatabaseType) {}

  async read(userId: string): Promise<ProfileDtoType> {
    const [profile] = await this.db
      .select({
        name: userTable.name,
        image: userTable.image,
        locale: profileTable.locale,
        timeZone: profileTable.timeZone,
      })
      .from(userTable)
      .leftJoin(profileTable, eq(profileTable.userId, userTable.id))
      .where(eq(userTable.id, userId));
    if (!profile) {
      throw new Error("The user of the workspace does not exist");
    }
    return profile;
  }

  async update(userId: string, { name, locale, timeZone }: UpdateProfileInputType): Promise<void> {
    await this.db.transaction(async (tx) => {
      if (name !== undefined) {
        await tx.update(userTable).set({ name }).where(eq(userTable.id, userId));
      }
      if (locale !== undefined || timeZone !== undefined) {
        await tx
          .insert(profileTable)
          .values({ userId, locale: locale ?? Locale.En, timeZone })
          .onConflictDoUpdate({ target: profileTable.userId, set: { locale, timeZone } });
      }
    });
  }

  async savePreferencesOnce(userId: string, { locale, timeZone }: ProfilePreferencesType): Promise<void> {
    await this.db
      .insert(profileTable)
      .values({ userId, locale, timeZone })
      .onConflictDoUpdate({ target: profileTable.userId, set: { timeZone }, setWhere: isNull(profileTable.timeZone) });
  }

  async saveTeachingSettings(userId: string, settings: TeachingSettingsType): Promise<void> {
    await this.db
      .insert(tutorSettingsTable)
      .values({ userId, ...settings })
      .onConflictDoUpdate({ target: tutorSettingsTable.userId, set: settings });
  }
}
