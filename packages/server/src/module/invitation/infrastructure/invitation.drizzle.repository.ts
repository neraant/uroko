import type { DbClientType } from "@workspace/database/client";
import { invitationTable, studentTable } from "@workspace/database/schema/student.schema";
import { and, count, desc, eq, gte, isNotNull, sql } from "drizzle-orm";
import type { InvitationRepositoryType } from "#src/module/invitation/application/port/invitation.port";
import type { InvitationType } from "#src/module/invitation/domain/invitation.entity";

const isStillOpen = sql`(${invitationTable.revokedAt} IS NULL AND ${invitationTable.acceptedAt} IS NULL)`;

export class InvitationDrizzleRepository implements InvitationRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(invitation: InvitationType): Promise<void> {
    await this.db.insert(invitationTable).values(invitation);
  }

  async findById(id: string): Promise<InvitationType | null> {
    const [invitation] = await this.db.select().from(invitationTable).where(eq(invitationTable.id, id));
    return invitation ?? null;
  }

  async findByTokenHash(tokenHash: string): Promise<InvitationType | null> {
    const [invitation] = await this.db.select().from(invitationTable).where(eq(invitationTable.tokenHash, tokenHash));
    return invitation ?? null;
  }

  async findLatest(studentId: string): Promise<InvitationType | null> {
    const [invitation] = await this.db
      .select()
      .from(invitationTable)
      .where(eq(invitationTable.studentId, studentId))
      .orderBy(desc(isStillOpen), desc(invitationTable.createdAt))
      .limit(1);
    return invitation ?? null;
  }

  async existsForTutor(tutorId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: invitationTable.id })
      .from(invitationTable)
      .innerJoin(studentTable, eq(studentTable.id, invitationTable.studentId))
      .where(eq(studentTable.tutorId, tutorId))
      .limit(1);
    return rows.length > 0;
  }

  async countEmailsSince(since: Date, sender: { tutorId: string; studentId?: string }): Promise<number> {
    const [result] = await this.db
      .select({ emails: count() })
      .from(invitationTable)
      .innerJoin(studentTable, eq(studentTable.id, invitationTable.studentId))
      .where(
        and(
          eq(studentTable.tutorId, sender.tutorId),
          sender.studentId ? eq(studentTable.id, sender.studentId) : undefined,
          isNotNull(invitationTable.email),
          gte(invitationTable.createdAt, since),
        ),
      );
    return result?.emails ?? 0;
  }

  async revokeOpen(studentId: string, now: Date): Promise<void> {
    await this.db
      .update(invitationTable)
      .set({ revokedAt: now })
      .where(and(eq(invitationTable.studentId, studentId), isStillOpen));
  }

  async markAccepted(id: string, now: Date): Promise<void> {
    await this.db.update(invitationTable).set({ acceptedAt: now }).where(eq(invitationTable.id, id));
  }
}
