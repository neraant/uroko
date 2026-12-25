import { createDatabase, type DatabaseType } from "@workspace/database/client";
import { type AppRouterType, createOrpcHandlers } from "#src/app/orpc.handler";
import { createAdminModule } from "#src/module/admin/admin.api";
import { type AuthConfigType, createAuthModule } from "#src/module/auth/auth.api";
import { createExampleModule } from "#src/module/example/example.api"; // TEMPLATE-EXAMPLE
import { createOutboxModule } from "#src/module/outbox/outbox.api";
import { readEnv } from "#src/shared/env";
import { createLogger, type LoggerType } from "#src/shared/log/app.logger";
import { createOpenScope } from "#src/shared/orpc/scope";
import { createRealtimeHandler } from "#src/shared/realtime/realtime.handler";
import { createServices, type ServicesType } from "#src/shared/service/service.factory";

type AppConfigType = {
  db: DatabaseType;
  logger: LoggerType;
  services: ServicesType;
  auth: AuthConfigType;
  apiDocs: boolean;
};

export function createApp({ db, logger, services, auth: authConfig, apiDocs }: AppConfigType) {
  const outbox = createOutboxModule({ db, logger, job: services.job });
  const auth = createAuthModule({ db, logger, config: authConfig });
  const admin = createAdminModule(db);
  const example = createExampleModule(db, services.realtime); // TEMPLATE-EXAMPLE

  const router = {
    auth: auth.router,
    example: example.router, // TEMPLATE-EXAMPLE
  } satisfies AppRouterType;

  const openScope = createOpenScope({
    getActor: (headers) => auth.api.getActor(headers),
    findWorkspace: (userId) => auth.api.findWorkspace(userId),
    logAdminCall: admin.api.logCall,
  });

  const handlers = createOrpcHandlers({
    router,
    logger,
    trustedOrigins: authConfig.trustedOrigins,
    openScope,
    apiDocs,
  });

  const handleRealtime = createRealtimeHandler({ realtime: services.realtime, openScope, logger, modules: [] });

  return { auth: auth.api, services, jobs: outbox.jobs, openScope, handleRealtime, ...handlers };
}

declare global {
  var __database: DatabaseType | undefined;
}

let app: ReturnType<typeof createApp> | undefined;

function createAppFromEnv() {
  const env = readEnv();
  const logger = createLogger();
  const services = createServices(env, logger);
  globalThis.__database ??= createDatabase(env.DATABASE_URL, (err) => logger.warn({ err }, "idle connection lost")).db;

  const newApp = createApp({
    db: globalThis.__database,
    logger,
    services,
    auth: {
      secret: env.BETTER_AUTH_SECRET,
      baseUrl: env.BETTER_AUTH_URL,
      trustedOrigins: env.trustedOrigins,
      rateLimit: env.AUTH_RATE_LIMIT,
    },
    apiDocs: env.NODE_ENV !== "production",
  });
  services.job.start(newApp.jobs);
  return newApp;
}

export function getApp() {
  return (app ??= createAppFromEnv());
}
