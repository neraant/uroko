import type { DatabaseType, TransactionType } from "@workspace/database/client";
import { z } from "zod";
import { ChooseCalendarUseCase } from "#src/module/google/application/choose-calendar.use-case";
import { DisconnectUseCase } from "#src/module/google/application/disconnect.use-case";
import { FinishConnectUseCase } from "#src/module/google/application/finish-connect.use-case";
import { GetConnectionUseCase } from "#src/module/google/application/get-connection.use-case";
import { GetSettingsUseCase } from "#src/module/google/application/get-settings.use-case";
import { GoogleAccess } from "#src/module/google/application/google-access";
import { GoogleJobKind } from "#src/module/google/application/port/google.port";
import { RevokeAccessUseCase } from "#src/module/google/application/revoke-access.use-case";
import { StartConnectUseCase } from "#src/module/google/application/start-connect.use-case";
import { SyncAllUseCase } from "#src/module/google/application/sync-all.use-case";
import { createGoogleTransaction, type OutboxBinderType } from "#src/module/google/infrastructure/google.transaction";
import { GoogleConnectionDrizzleRepository } from "#src/module/google/infrastructure/google-connection.drizzle.repository";
import { GoogleEventDrizzleRepository } from "#src/module/google/infrastructure/google-event.drizzle.repository";
import { createConnectState } from "#src/module/google/infrastructure/sealed-connect-state";
import { createSecretBox } from "#src/module/google/infrastructure/secret-box";
import { createGoogleRouter } from "#src/module/google/transport/google.router";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { GooglePortType } from "#src/shared/service/google/google.port";

type GoogleModuleDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  services: { google: GooglePortType };
  config: { secret: string; baseUrl: string };
  outbox: OutboxBinderType;
  clock?: () => Date;
};

const syncAllDataSchema = z.object({ tutorId: z.string() });
const revokeDataSchema = z.object({ userId: z.string(), grantId: z.string() });

export function createGoogleModule({ db, logger, services, config, outbox, clock }: GoogleModuleDepsType) {
  const { google } = services;
  const box = createSecretBox(config.secret);
  const connections = new GoogleConnectionDrizzleRepository(db, box);
  const events = new GoogleEventDrizzleRepository(db);
  const transaction = createGoogleTransaction(db, box, outbox);
  const access = new GoogleAccess(connections, google);
  const connectState = createConnectState(box, clock);
  const redirectUri = new URL("/api/google/callback", config.baseUrl).toString();

  const finishConnect = new FinishConnectUseCase({ transaction, google, connectState, redirectUri, logger });
  const revokeAccess = new RevokeAccessUseCase(connections, google);
  const syncAll = new SyncAllUseCase({ connections, events, access, google });

  return {
    api: { finishConnect: finishConnect.execute.bind(finishConnect) },
    router: createGoogleRouter({
      getConnection: new GetConnectionUseCase(connections),
      getSettings: new GetSettingsUseCase({ connections, access, google, logger }),
      startConnect: new StartConnectUseCase({ google, connectState, redirectUri }),
      chooseCalendar: new ChooseCalendarUseCase({ connections, access, google, transaction }),
      disconnect: new DisconnectUseCase(transaction),
    }),
    events: {},
    outbox: {
      [GoogleJobKind.SyncAll]: {
        isLong: true,
        run: async ({ data }) => {
          const hasMore = await syncAll.execute(syncAllDataSchema.parse(data).tutorId);
          return hasMore ? { continueAt: new Date() } : undefined;
        },
      },
      [GoogleJobKind.Revoke]: { run: ({ data }) => revokeAccess.execute(revokeDataSchema.parse(data)) },
    },
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [
      {
        countLosses: () => Promise.resolve({}),
        addCleanupJobs: async (userId, tx) => {
          const connection = await new GoogleConnectionDrizzleRepository(tx, box).find(userId);
          if (connection) {
            const data = { userId, grantId: connection.grantId };
            await outbox.bindTo(tx).add({ kind: GoogleJobKind.Revoke, data });
          }
        },
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}
