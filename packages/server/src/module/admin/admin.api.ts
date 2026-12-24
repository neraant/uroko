import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { DatabaseType } from "@workspace/database/client";
import { AdminLogDrizzleRepository } from "#src/module/admin/infrastructure/admin-log.drizzle.repository";
import type { CallType } from "#src/shared/orpc/scope";

export function createAdminModule(db: DatabaseType) {
  const log = new AdminLogDrizzleRepository(db);

  return {
    api: { logCall: (scope: ScopeType, call: CallType) => log.insert(scope, call) },
  };
}
