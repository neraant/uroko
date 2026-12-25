import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { profilePreferencesSchema } from "@workspace/contract/profile/profile.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { profileTable, tutorSettingsTable } from "@workspace/database/schema/profile.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GetProfileUseCase } from "#src/module/profile/application/get-profile.use-case";
import { GetTeachingSettingsUseCase } from "#src/module/profile/application/get-teaching-settings.use-case";
import { InitializeProfileUseCase } from "#src/module/profile/application/initialize-profile.use-case";
import { UpdateProfileUseCase } from "#src/module/profile/application/update-profile.use-case";
import { UpdateTeachingSettingsUseCase } from "#src/module/profile/application/update-teaching-settings.use-case";
import { ProfileDrizzleRepository } from "#src/module/profile/infrastructure/profile.drizzle.repository";
import { UserSettingsDrizzleRepository } from "#src/module/profile/infrastructure/user-settings.drizzle.repository";

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Anna", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "James", role: UserRole.Tutor };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

describe("profile", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let getProfile: GetProfileUseCase;
  let initializeProfile: InitializeProfileUseCase;
  let updateProfile: UpdateProfileUseCase;
  let getTeachingSettings: GetTeachingSettingsUseCase;
  let updateTeachingSettings: UpdateTeachingSettingsUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    const profiles = new ProfileDrizzleRepository(database.db);
    getProfile = new GetProfileUseCase(profiles);
    initializeProfile = new InitializeProfileUseCase(profiles);
    updateProfile = new UpdateProfileUseCase(profiles);
    getTeachingSettings = new GetTeachingSettingsUseCase(new UserSettingsDrizzleRepository(database.db));
    updateTeachingSettings = new UpdateTeachingSettingsUseCase(profiles);
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(tutorSettingsTable);
    await db.delete(profileTable);
    await db.delete(userTable);
    await db
      .insert(userTable)
      .values([tutor, otherTutor, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
  });

  afterAll(async () => {
    await database.drop();
  });

  it("saves the browser time zone at the first sign-in only", async () => {
    await initializeProfile.execute(toScope(tutor), { locale: "ru", timeZone: "Europe/Minsk" });

    const second = await initializeProfile.execute(toScope(tutor), { locale: "en", timeZone: "Asia/Tokyo" });

    expect(second).toMatchObject({ locale: "ru", timeZone: "Europe/Minsk" });
  });

  it("adds the browser time zone to a profile that has only a language", async () => {
    await updateProfile.execute(toScope(tutor), { locale: "ru" });

    const initialized = await initializeProfile.execute(toScope(tutor), { locale: "en", timeZone: "Europe/Minsk" });

    expect(initialized).toMatchObject({ locale: "ru", timeZone: "Europe/Minsk" });
  });

  it("does not give the admin's time zone to the user whose workspace is open", async () => {
    await initializeProfile.execute(toScope(admin, tutor), { locale: "en", timeZone: "Asia/Tokyo" });

    expect(await getProfile.execute(toScope(tutor))).toMatchObject({ locale: null, timeZone: null });
  });

  it("changes only the given fields, also when two changes arrive together", async () => {
    await initializeProfile.execute(toScope(tutor), { locale: "ru", timeZone: "Europe/Minsk" });

    await Promise.all([
      updateProfile.execute(toScope(tutor), { locale: "en" }),
      updateProfile.execute(toScope(tutor), { timeZone: "Europe/Warsaw" }),
      updateProfile.execute(toScope(tutor), { name: "Anna Petrova" }),
    ]);

    expect(await getProfile.execute(toScope(tutor))).toEqual({
      name: "Anna Petrova",
      image: null,
      locale: "en",
      timeZone: "Europe/Warsaw",
    });
  });

  it("lets an admin change the profile of the open workspace and nobody else's", async () => {
    await updateProfile.execute(toScope(admin, tutor), { name: "Renamed" });

    expect(await getProfile.execute(toScope(tutor))).toMatchObject({ name: "Renamed" });
    expect(await getProfile.execute(toScope(otherTutor))).toMatchObject({ name: "James" });
    expect(await getProfile.execute(toScope(admin))).toMatchObject({ name: "Admin" });
  });

  it.each(["+03:00", "Mars/Olympus", ""])("rejects %j as a time zone", (timeZone) => {
    expect(profilePreferencesSchema.safeParse({ locale: "en", timeZone }).success).toBe(false);
  });

  it("has no currency until the tutor chooses one, and keeps settings of tutors apart", async () => {
    const settings = { currency: "PLN", lessonDurationMinutes: 45, lessonPrice: 120_50 } as const;

    await updateTeachingSettings.execute(toScope(tutor), settings);

    expect(await getTeachingSettings.execute(toScope(tutor))).toEqual(settings);
    expect(await getTeachingSettings.execute(toScope(otherTutor))).toEqual({
      currency: null,
      lessonDurationMinutes: 60,
      lessonPrice: null,
    });
  });

  it("removes the default price when it is cleared", async () => {
    const settings = { currency: "PLN", lessonDurationMinutes: 45, lessonPrice: 120_50 } as const;
    await updateTeachingSettings.execute(toScope(tutor), settings);

    await updateTeachingSettings.execute(toScope(tutor), { ...settings, lessonPrice: null });

    expect(await getTeachingSettings.execute(toScope(tutor))).toEqual({ ...settings, lessonPrice: null });
  });
});
