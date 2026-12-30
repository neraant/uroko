import { createRouterClient } from "@orpc/server";
import type { ActorType } from "@workspace/contract/auth/auth.schema";
import { parseEnv } from "@workspace/contract/shared/env.schema";
import type { DatabaseType } from "@workspace/database/client";
import { createApp } from "#src/app/app.container";
import { createLogger } from "#src/shared/log/app.logger";
import { createServices, type ServicesType } from "#src/shared/service/service.factory";

const BASE_URL = "http://localhost:3000";
const SECRET = "test-secret-test-secret-test-secret";

/** All modules wired as in the app, on a test database. */
export function createTestApp(db: DatabaseType, services: Partial<ServicesType> = {}) {
  const logger = createLogger("silent");
  const env = parseEnv({ DATABASE_URL: "unused", BETTER_AUTH_SECRET: SECRET, BETTER_AUTH_URL: BASE_URL });
  const { modules, jobs } = createApp({
    db,
    logger,
    services: { ...createServices(env, logger), ...services },
    auth: { secret: SECRET, baseUrl: BASE_URL, trustedOrigins: [BASE_URL], rateLimit: false },
    apiDocs: false,
  });

  return {
    modules,
    jobs,
    lessonsAs: (actor: ActorType, workspace: ActorType = actor) =>
      createRouterClient(modules.lesson.router, {
        context: { headers: new Headers(), logger, openScope: () => Promise.resolve({ actor, workspace }) },
      }),
  };
}
