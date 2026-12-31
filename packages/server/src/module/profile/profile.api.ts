import type { DeletionLossesType } from "@workspace/contract/profile/account-deletion.schema";
import { type DatabaseType, type DbClientType, runAfterCommit, type TransactionType } from "@workspace/database/client";
import { ConfirmAccountDeletionUseCase } from "#src/module/profile/application/confirm-account-deletion.use-case";
import { GetAccountDeletionUseCase } from "#src/module/profile/application/get-account-deletion.use-case";
import { GetProfileUseCase } from "#src/module/profile/application/get-profile.use-case";
import { GetTeachingSettingsUseCase } from "#src/module/profile/application/get-teaching-settings.use-case";
import { InitializeProfileUseCase } from "#src/module/profile/application/initialize-profile.use-case";
import type { AccountDeletionTransactionType } from "#src/module/profile/application/port/account-deletion.port";
import type { UserSettingsRepositoryType } from "#src/module/profile/application/port/user-settings.port";
import { RequestAccountDeletionUseCase } from "#src/module/profile/application/request-account-deletion.use-case";
import {
  createDeletionEmailHandler,
  DELETION_EMAIL_KIND,
} from "#src/module/profile/application/send-deletion-email.job";
import { UpdateProfileUseCase } from "#src/module/profile/application/update-profile.use-case";
import { UpdateTeachingSettingsUseCase } from "#src/module/profile/application/update-teaching-settings.use-case";
import { AccountDrizzleRepository } from "#src/module/profile/infrastructure/account.drizzle.repository";
import { createDeletionLink } from "#src/module/profile/infrastructure/deletion.link";
import { ProfileDrizzleRepository } from "#src/module/profile/infrastructure/profile.drizzle.repository";
import { UserSettingsDrizzleRepository } from "#src/module/profile/infrastructure/user-settings.drizzle.repository";
import { createProfileRouter } from "#src/module/profile/transport/profile.router";
import type { AppModuleType, DeletionStepType } from "#src/shared/module/app.module";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import { announceAccessChange } from "#src/shared/realtime/channel.access";
import type { EmailPortType } from "#src/shared/service/email/email.port";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

export type ProfileApiType = UserSettingsRepositoryType & {
  bindTo: (client: DbClientType) => UserSettingsRepositoryType;
};

type DeletionSourceType = { deletion: DeletionStepType<TransactionType>[] };

type ProfileModuleDepsType = {
  db: DatabaseType;
  services: { email: Pick<EmailPortType, "send">; realtime: Pick<RealtimePortType, "publish"> };
  config: { secret: string; baseUrl: string };
  outbox: { bindTo: (client: DbClientType) => OutboxPortType };
  modules: () => Record<string, DeletionSourceType> & {
    auth: DeletionSourceType & { api: { findUser: (userId: string) => Promise<{ email: string } | null> } };
  };
};

const createReads = (client: DbClientType) => new UserSettingsDrizzleRepository(client);

export function createProfileModule({ db, services, config, outbox, modules }: ProfileModuleDepsType) {
  const profiles = new ProfileDrizzleRepository(db);
  const settings = createReads(db);
  const api: ProfileApiType = Object.assign(createReads(db), { bindTo: createReads });

  const accounts = new AccountDrizzleRepository(db);
  const link = createDeletionLink(config);
  const getDeletionSteps = () => Object.values(modules()).flatMap(({ deletion }) => deletion);
  const countLosses = async (userId: string): Promise<DeletionLossesType> => {
    const losses = await Promise.all(getDeletionSteps().flatMap((step) => step.countLosses?.(userId) ?? []));
    return Object.assign({}, ...losses) as DeletionLossesType;
  };
  const transaction: AccountDeletionTransactionType = (work) =>
    db.transaction((tx) =>
      work({
        accounts: new AccountDrizzleRepository(tx),
        outbox: outbox.bindTo(tx),
        prepareModules: async (userId) => {
          for (const step of getDeletionSteps()) {
            await step.beforeDelete?.(userId, tx);
          }
        },
        announceLater: (userId) =>
          runAfterCommit(tx, `profile.deleted:${userId}`, () => announceAccessChange(services.realtime, userId)),
      }),
    );

  return {
    api,
    router: createProfileRouter({
      getProfile: new GetProfileUseCase(profiles),
      updateProfile: new UpdateProfileUseCase(profiles),
      initializeProfile: new InitializeProfileUseCase(profiles),
      getTeachingSettings: new GetTeachingSettingsUseCase(settings),
      updateTeachingSettings: new UpdateTeachingSettingsUseCase(profiles),
      getDeletion: new GetAccountDeletionUseCase(accounts, countLosses),
      requestDeletion: new RequestAccountDeletionUseCase(transaction, link),
      confirmDeletion: new ConfirmAccountDeletionUseCase(transaction, link),
    }),
    events: {},
    outbox: {
      [DELETION_EMAIL_KIND]: createDeletionEmailHandler({
        accounts,
        findUser: (userId) => modules().auth.api.findUser(userId),
        findLocale: async (userId) => (await settings.findPreferences(userId))?.locale,
        link,
        email: services.email,
      }),
    },
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
