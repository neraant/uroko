import type { DbClientType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { callSessionTable } from "@workspace/database/schema/call.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { and, eq, exists, inArray, isNull, or } from "drizzle-orm";
import type { CallSessionRepositoryType, CallSessionType } from "#src/module/call/application/port/call.port";

const sessionColumns = { id: callSessionTable.id, lessonId: callSessionTable.lessonId };

export class CallSessionDrizzleRepository implements CallSessionRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async findActive(lessonId: string): Promise<CallSessionType | null> {
    const [session] = await this.db
      .select(sessionColumns)
      .from(callSessionTable)
      .where(and(eq(callSessionTable.lessonId, lessonId), isNull(callSessionTable.endedAt)));
    return session ?? null;
  }

  async findActiveById(id: string): Promise<CallSessionType | null> {
    const [session] = await this.db
      .select(sessionColumns)
      .from(callSessionTable)
      .where(and(eq(callSessionTable.id, id), isNull(callSessionTable.endedAt)));
    return session ?? null;
  }

  async listActivePossiblyJoinedBy(userId: string): Promise<CallSessionType[]> {
    const tutorIds = this.db
      .select({ id: studentTable.tutorId })
      .from(studentTable)
      .where(eq(studentTable.userId, userId));
    const admin = this.db
      .select({ id: userTable.id })
      .from(userTable)
      .where(and(eq(userTable.id, userId), eq(userTable.role, "admin")));
    return this.db
      .select(sessionColumns)
      .from(callSessionTable)
      .innerJoin(lessonTable, eq(lessonTable.id, callSessionTable.lessonId))
      .where(
        and(
          isNull(callSessionTable.endedAt),
          or(eq(lessonTable.tutorId, userId), inArray(lessonTable.tutorId, tutorIds), exists(admin)),
        ),
      );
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
