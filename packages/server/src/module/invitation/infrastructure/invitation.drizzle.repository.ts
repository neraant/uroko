import type { DbClientType } from "@workspace/database/client";
import { invitationTable } from "@workspace/database/schema/student.schema";
import { and, desc, eq, gte, isNotNull, isNull } from "drizzle-orm";
import type { InvitationRepositoryType } from "#src/module/invitation/application/port/invitation.port";
import type { InvitationType } from "#src/module/invitation/domain/invitation.entity";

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
      .orderBy(desc(invitationTable.createdAt))
      .limit(1);
    return invitation ?? null;
  }

  async countEmailsSince(studentId: string, since: Date): Promise<number> {
    return this.db.$count(
      invitationTable,
      and(
        eq(invitationTable.studentId, studentId),
        isNotNull(invitationTable.email),
        gte(invitationTable.createdAt, since),
      ),
    );
  }

  async revokeOpen(studentId: string, now: Date): Promise<void> {
    await this.db
      .update(invitationTable)
      .set({ revokedAt: now })
      .where(
        and(
          eq(invitationTable.studentId, studentId),
          isNull(invitationTable.revokedAt),
          isNull(invitationTable.acceptedAt),
        ),
      );
  }

  async markAccepted(id: string, now: Date): Promise<void> {
    await this.db.update(invitationTable).set({ acceptedAt: now }).where(eq(invitationTable.id, id));
  }
}
