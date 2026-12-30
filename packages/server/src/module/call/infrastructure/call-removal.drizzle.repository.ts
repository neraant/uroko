import type { DbClientType } from "@workspace/database/client";
import { callRemovalTable } from "@workspace/database/schema/call.schema";
import { and, eq } from "drizzle-orm";
import type { CallRemovalRepositoryType } from "#src/module/call/application/port/call.port";

const isRemoval = (callSessionId: string, userId: string) =>
  and(eq(callRemovalTable.callSessionId, callSessionId), eq(callRemovalTable.userId, userId));

export class CallRemovalDrizzleRepository implements CallRemovalRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async has(sessionId: string, userId: string): Promise<boolean> {
    return (await this.db.$count(callRemovalTable, isRemoval(sessionId, userId))) > 0;
  }

  async list(sessionId: string): Promise<string[]> {
    const removals = await this.db
      .select({ userId: callRemovalTable.userId })
      .from(callRemovalTable)
      .where(eq(callRemovalTable.callSessionId, sessionId));
    return removals.map(({ userId }) => userId);
  }

  async add(callSessionId: string, userId: string): Promise<void> {
    await this.db.insert(callRemovalTable).values({ callSessionId, userId }).onConflictDoNothing();
  }

  async delete(sessionId: string, userId: string): Promise<void> {
    await this.db.delete(callRemovalTable).where(isRemoval(sessionId, userId));
  }
}
