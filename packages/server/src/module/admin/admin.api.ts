import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { DatabaseType, TransactionType } from "@workspace/database/client";
import { AdminLogDrizzleRepository } from "#src/module/admin/infrastructure/admin-log.drizzle.repository";
import { adminRouter } from "#src/module/admin/transport/admin.router";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { CallType } from "#src/shared/orpc/scope";

export function createAdminModule({ db }: { db: DatabaseType }) {
  const log = new AdminLogDrizzleRepository(db);

  return {
    api: { logCall: (scope: ScopeType, call: CallType) => log.insert(scope, call) },
    router: adminRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
