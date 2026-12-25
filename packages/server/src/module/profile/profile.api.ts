import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import type { UserSettingsRepositoryType } from "#src/module/profile/application/port/user-settings.port";
import { UserSettingsDrizzleRepository } from "#src/module/profile/infrastructure/user-settings.drizzle.repository";
import { profileRouter } from "#src/module/profile/transport/profile.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export type ProfileApiType = UserSettingsRepositoryType & {
  /** The same reads inside a transaction. */
  bindTo: (client: DbClientType) => UserSettingsRepositoryType;
};

const createReads = (client: DbClientType) => new UserSettingsDrizzleRepository(client);

export function createProfileModule({ db }: { db: DatabaseType }) {
  const api: ProfileApiType = Object.assign(createReads(db), { bindTo: createReads });

  return {
    api,
    router: profileRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
