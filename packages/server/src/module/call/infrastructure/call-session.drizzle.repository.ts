import type { DbClientType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { callSessionTable } from "@workspace/database/schema/call.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { and, eq, exists, inArray, isNotNull, isNull, or, type SQL, sql } from "drizzle-orm";
import type { CallSessionRepositoryType } from "#src/module/call/application/port/call.port";
import type { CallSessionType } from "#src/module/call/domain/call.policy";

const isActive = (id: string) => and(eq(callSessionTable.id, id), isNull(callSessionTable.endedAt));

export class CallSessionDrizzleRepository implements CallSessionRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async findActiveOrLastEnded(lessonId: string): Promise<CallSessionType | null> {
    const [session] = await this.selectSessions()
      .where(eq(callSessionTable.lessonId, lessonId))
      .orderBy(sql`${callSessionTable.endedAt} DESC NULLS FIRST`)
      .limit(1);
    return session ?? null;
  }

  async findById(id: string): Promise<CallSessionType | null> {
    const [session] = await this.selectSessions().where(eq(callSessionTable.id, id));
    return session ?? null;
  }

  async listActive(): Promise<CallSessionType[]> {
    return this.selectSessions().where(isNull(callSessionTable.endedAt));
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
    return this.selectSessions().where(
      and(
        isNull(callSessionTable.endedAt),
        or(eq(lessonTable.tutorId, userId), inArray(lessonTable.tutorId, tutorIds), exists(admin)),
      ),
    );
  }

  async start({ tutorAwaySince, ...session }: Parameters<CallSessionRepositoryType["start"]>[0]): Promise<boolean> {
    const started = await this.db
      .insert(callSessionTable)
      .values({ ...session, tutorLeftAt: tutorAwaySince })
      .onConflictDoNothing()
      .returning({ id: callSessionTable.id });
    return started.length > 0;
  }

  markTutorLeft(id: string, awaySince: Date): Promise<boolean> {
    return this.update({ tutorLeftAt: awaySince }, and(isActive(id), isNull(callSessionTable.tutorLeftAt)));
  }

  markTutorReturned(id: string): Promise<boolean> {
    return this.update({ tutorLeftAt: null }, and(isActive(id), isNotNull(callSessionTable.tutorLeftAt)));
  }

  async restartTutorAbsence(id: string, awaySince: Date): Promise<void> {
    await this.update({ tutorLeftAt: awaySince }, and(isActive(id), isNotNull(callSessionTable.tutorLeftAt)));
  }

  end(id: string, endedAt: Date, condition?: { ifTutorAwaySince: Date }): Promise<boolean> {
    return this.update(
      { endedAt },
      and(isActive(id), condition && eq(callSessionTable.tutorLeftAt, condition.ifTutorAwaySince)),
    );
  }

  private async update(
    values: Partial<Pick<typeof callSessionTable.$inferSelect, "tutorLeftAt" | "endedAt">>,
    where: SQL | undefined,
  ): Promise<boolean> {
    const updated = await this.db
      .update(callSessionTable)
      .set(values)
      .where(where)
      .returning({ id: callSessionTable.id });
    return updated.length > 0;
  }

  private selectSessions() {
    return this.db
      .select({
        id: callSessionTable.id,
        lessonId: callSessionTable.lessonId,
        tutorId: lessonTable.tutorId,
        startedAt: callSessionTable.startedAt,
        tutorAwaySince: callSessionTable.tutorLeftAt,
        endedAt: callSessionTable.endedAt,
      })
      .from(callSessionTable)
      .innerJoin(lessonTable, eq(lessonTable.id, callSessionTable.lessonId))
      .$dynamic();
  }
}
