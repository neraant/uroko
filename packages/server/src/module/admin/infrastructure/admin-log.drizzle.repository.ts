import { randomUUID } from "node:crypto";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { DbClientType } from "@workspace/database/client";
import { adminLogTable } from "@workspace/database/schema/admin-log.schema";
import type { CallType } from "#src/shared/orpc/scope";

export class AdminLogDrizzleRepository {
  constructor(private readonly db: DbClientType) {}

  async insert({ actor, workspace }: ScopeType, call: CallType): Promise<void> {
    await this.db.insert(adminLogTable).values({
      id: randomUUID(),
      adminId: actor.userId,
      adminName: actor.name,
      workspaceId: workspace.userId,
      workspaceName: workspace.name,
      ...call,
    });
  }
}
