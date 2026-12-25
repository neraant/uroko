import type { DbClientType } from "@workspace/database/client";
import { studentTable } from "@workspace/database/schema/student.schema";
import { and, eq, isNotNull, ne } from "drizzle-orm";
import { isUniqueViolation } from "#src/shared/database/query-error";

export type StudentLinkType = {
  id: string;
  tutorId: string;
  email: string | null;
  userId: string | null;
  disconnectedAt: Date | null;
};

const linkColumns = {
  id: studentTable.id,
  tutorId: studentTable.tutorId,
  email: studentTable.email,
  userId: studentTable.userId,
  disconnectedAt: studentTable.disconnectedAt,
};

export class StudentLinkDrizzleRepository {
  constructor(private readonly db: DbClientType) {}

  async findCard(id: string): Promise<StudentLinkType | null> {
    const [card] = await this.db.select(linkColumns).from(studentTable).where(eq(studentTable.id, id));
    return card ?? null;
  }

  async findCardForUpdate(id: string): Promise<StudentLinkType | null> {
    const [card] = await this.db.select(linkColumns).from(studentTable).where(eq(studentTable.id, id)).for("update");
    return card ?? null;
  }

  async connect({ id, tutorId }: StudentLinkType, userId: string): Promise<"connected" | "hasAnotherCard"> {
    const isLeftoverOfThisAccount = and(
      eq(studentTable.tutorId, tutorId),
      eq(studentTable.userId, userId),
      ne(studentTable.id, id),
      isNotNull(studentTable.disconnectedAt),
    );
    await this.db.update(studentTable).set({ userId: null }).where(isLeftoverOfThisAccount);

    try {
      await this.db.update(studentTable).set({ userId, disconnectedAt: null }).where(eq(studentTable.id, id));
      return "connected";
    } catch (err) {
      if (isUniqueViolation(err, "student_tutor_user_unique")) {
        return "hasAnotherCard";
      }
      throw err;
    }
  }

  async disconnect(id: string, now: Date): Promise<void> {
    await this.db.update(studentTable).set({ disconnectedAt: now }).where(eq(studentTable.id, id));
  }
}
