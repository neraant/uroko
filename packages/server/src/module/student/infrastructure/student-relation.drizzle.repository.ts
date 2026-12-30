import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { StudentOptionDtoType } from "@workspace/contract/student/student-option.schema";
import type { DbClientType } from "@workspace/database/client";
import { studentTable } from "@workspace/database/schema/student.schema";
import { and, asc, eq, inArray, isNull, type SQL } from "drizzle-orm";
import type { StudentRelationRepositoryType } from "#src/module/student/application/port/student-relation.port";
import type { StudentCardType } from "#src/module/student/domain/student-relation";

export class StudentRelationDrizzleRepository implements StudentRelationRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async find(id: string): Promise<StudentCardType | null> {
    const [card] = await this.list(eq(studentTable.id, id));
    return card ?? null;
  }

  async findForUpdate(id: string): Promise<StudentCardType | null> {
    const [row] = await this.select(eq(studentTable.id, id)).for("update");
    return row ? toCard(row) : null;
  }

  async listOfTutor(tutorId: string, ids: string[]): Promise<StudentCardType[]> {
    return this.list(and(eq(studentTable.tutorId, tutorId), inArray(studentTable.id, ids)));
  }

  async listOfTutorWithAnyAccess(tutorId: string): Promise<StudentCardType[]> {
    return this.list(eq(studentTable.tutorId, tutorId));
  }

  async listOfUser(userId: string): Promise<StudentCardType[]> {
    return this.list(eq(studentTable.userId, userId));
  }

  async listOptions(tutorId: string): Promise<StudentOptionDtoType[]> {
    const { id, name, lessonPrice, currency } = studentTable;
    const rows = await this.db
      .select({ id, name, lessonPrice, currency })
      .from(studentTable)
      .where(and(eq(studentTable.tutorId, tutorId), isNull(studentTable.archivedAt)))
      .orderBy(asc(name), asc(id));
    return rows.map((row) => ({ ...row, currency: currencySchema.parse(row.currency) }));
  }

  private async list(filter: SQL | undefined): Promise<StudentCardType[]> {
    return (await this.select(filter)).map(toCard);
  }

  private select(filter: SQL | undefined) {
    const { id, tutorId, userId, name, lessonPrice, currency, archivedAt, disconnectedAt } = studentTable;
    return this.db
      .select({ id, tutorId, userId, name, lessonPrice, currency, archivedAt, disconnectedAt })
      .from(studentTable)
      .where(filter)
      .orderBy(asc(name), asc(id))
      .$dynamic();
  }
}

const toCard = (row: Omit<StudentCardType, "currency"> & { currency: string }): StudentCardType => ({
  ...row,
  currency: currencySchema.parse(row.currency),
});
