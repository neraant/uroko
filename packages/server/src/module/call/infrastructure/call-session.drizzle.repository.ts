import type { DbClientType } from "@workspace/database/client";
import { callSessionTable } from "@workspace/database/schema/call.schema";
import { and, eq, isNull } from "drizzle-orm";
import type { CallSessionRepositoryType, CallSessionType } from "#src/module/call/application/port/call.port";

export class CallSessionDrizzleRepository implements CallSessionRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async findActive(lessonId: string): Promise<CallSessionType | null> {
    const [session] = await this.db
      .select({ id: callSessionTable.id, lessonId: callSessionTable.lessonId })
      .from(callSessionTable)
      .where(and(eq(callSessionTable.lessonId, lessonId), isNull(callSessionTable.endedAt)));
    return session ?? null;
  }

  async start(session: CallSessionType): Promise<boolean> {
    const started = await this.db
      .insert(callSessionTable)
      .values(session)
      .onConflictDoNothing()
      .returning({ id: callSessionTable.id });
    return started.length > 0;
  }
}
