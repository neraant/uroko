import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { GetProfileUseCase } from "#src/module/profile/application/get-profile.use-case";
import { GetTeachingSettingsUseCase } from "#src/module/profile/application/get-teaching-settings.use-case";
import { InitializeProfileUseCase } from "#src/module/profile/application/initialize-profile.use-case";
import type { UserSettingsRepositoryType } from "#src/module/profile/application/port/user-settings.port";
import { UpdateProfileUseCase } from "#src/module/profile/application/update-profile.use-case";
import { UpdateTeachingSettingsUseCase } from "#src/module/profile/application/update-teaching-settings.use-case";
import { ProfileDrizzleRepository } from "#src/module/profile/infrastructure/profile.drizzle.repository";
import { UserSettingsDrizzleRepository } from "#src/module/profile/infrastructure/user-settings.drizzle.repository";
import { createProfileRouter } from "#src/module/profile/transport/profile.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export type ProfileApiType = UserSettingsRepositoryType & {
  bindTo: (client: DbClientType) => UserSettingsRepositoryType;
};

const createReads = (client: DbClientType) => new UserSettingsDrizzleRepository(client);

export function createProfileModule({ db }: { db: DatabaseType }) {
  const profiles = new ProfileDrizzleRepository(db);
  const settings = createReads(db);
  const api: ProfileApiType = Object.assign(createReads(db), { bindTo: createReads });

  return {
    api,
    router: createProfileRouter({
      getProfile: new GetProfileUseCase(profiles),
      updateProfile: new UpdateProfileUseCase(profiles),
      initializeProfile: new InitializeProfileUseCase(profiles),
      getTeachingSettings: new GetTeachingSettingsUseCase(settings),
      updateTeachingSettings: new UpdateTeachingSettingsUseCase(profiles),
    }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
