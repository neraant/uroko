import { UserRole, type UserRoleType } from "@workspace/contract/auth/auth.schema";
import type { DbClientType } from "@workspace/database/client";
import { userTable, verificationTable } from "@workspace/database/schema/auth.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { lessonSeriesTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { and, asc, eq, gt, inArray, like, not, or } from "drizzle-orm";
import type {
  AccountRepositoryType,
  DeletionRequestType,
} from "#src/module/profile/application/port/account-deletion.port";

const IDENTIFIER_PREFIX = "account-deletion:";

const isOpenRequestOf = (userId: string, now: Date) =>
  and(
    like(verificationTable.identifier, `${IDENTIFIER_PREFIX}%`),
    eq(verificationTable.value, userId),
    gt(verificationTable.expiresAt, now),
  );

export class AccountDrizzleRepository implements AccountRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async lock(userId: string, role: UserRoleType): Promise<void> {
    const isUser = eq(userTable.id, userId);
    await this.db
      .select({ id: userTable.id })
      .from(userTable)
      .where(role === UserRole.Admin ? or(isUser, eq(userTable.role, UserRole.Admin)) : isUser)
      .orderBy(asc(userTable.id))
      .for("update");
  }

  async isLastAdmin(userId: string): Promise<boolean> {
    const admins = await this.db
      .select({ id: userTable.id })
      .from(userTable)
      .where(and(eq(userTable.role, UserRole.Admin), or(eq(userTable.id, userId), not(userTable.banned))));
    return admins.length === 1 && admins[0]?.id === userId;
  }

  async countOpenRequests(userId: string, now: Date): Promise<number> {
    return this.db.$count(verificationTable, isOpenRequestOf(userId, now));
  }

  async saveRequest({ id, tokenHash, userId, expiresAt }: DeletionRequestType): Promise<void> {
    await this.db
      .insert(verificationTable)
      .values({ id, identifier: `${IDENTIFIER_PREFIX}${tokenHash}`, value: userId, expiresAt });
  }

  async findRequest(id: string): Promise<DeletionRequestType | null> {
    const [row] = await this.db.select().from(verificationTable).where(eq(verificationTable.id, id));
    return row
      ? {
          id,
          tokenHash: row.identifier.slice(IDENTIFIER_PREFIX.length),
          userId: row.value,
          expiresAt: row.expiresAt,
        }
      : null;
  }

  async hasOpenRequest(
    { tokenHash, userId }: Pick<DeletionRequestType, "tokenHash" | "userId">,
    now: Date,
  ): Promise<boolean> {
    const isThisLink = eq(verificationTable.identifier, `${IDENTIFIER_PREFIX}${tokenHash}`);
    return (await this.db.$count(verificationTable, and(isThisLink, isOpenRequestOf(userId, now)))) > 0;
  }

  async delete(userId: string): Promise<void> {
    await this.db.delete(verificationTable).where(eq(verificationTable.value, userId));
    await this.deleteLessons(userId);
    await this.db.delete(userTable).where(eq(userTable.id, userId));
  }

  /**
   * A participant of a lesson and a charge do not go with a cascade, so the order matters. Postgres runs the cascades
   * of one DELETE in the order of internal trigger names, which can differ between databases.
   */
  private async deleteLessons(tutorId: string): Promise<void> {
    const students = this.db
      .select({ id: studentTable.id })
      .from(studentTable)
      .where(eq(studentTable.tutorId, tutorId));
    await this.db.delete(chargeTable).where(inArray(chargeTable.studentId, students));
    await this.db.delete(lessonTable).where(eq(lessonTable.tutorId, tutorId));
    await this.db.delete(lessonSeriesTable).where(eq(lessonSeriesTable.tutorId, tutorId));
  }
}
