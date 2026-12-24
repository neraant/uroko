import { currencySchema } from "@workspace/contract/shared/currency.schema";
import { StudentStatus } from "@workspace/contract/student/student.schema";
import type { DatabaseType, DbClientType } from "@workspace/database/client";
import { studentTable } from "@workspace/database/schema/student.schema";
import { and, asc, desc, eq, getTableColumns, ilike, inArray, isNotNull, isNull, notInArray, sql } from "drizzle-orm";
import type {
  ListStudentsQueryType,
  StudentRepositoryType,
  StudentRowType,
  StudentTransactionType,
} from "#src/module/student/application/port/student.port";
import type { StudentType } from "#src/module/student/domain/student.entity";

const { updatedAt: _updatedAt, ...studentColumns } = getTableColumns(studentTable);

export class StudentDrizzleRepository implements StudentRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(student: StudentType): Promise<void> {
    await this.db.insert(studentTable).values(student);
  }

  async findById(id: string): Promise<StudentType | null> {
    const [row] = await this.db.select(studentColumns).from(studentTable).where(eq(studentTable.id, id));
    return row ? toStudent(row) : null;
  }

  async findByIdForUpdate(id: string): Promise<StudentType | null> {
    const [row] = await this.db.select(studentColumns).from(studentTable).where(eq(studentTable.id, id)).for("update");
    return row ? toStudent(row) : null;
  }

  async update({ id, ...changes }: StudentType): Promise<void> {
    await this.db.update(studentTable).set(changes).where(eq(studentTable.id, id));
  }

  async listByTutor(query: ListStudentsQueryType): Promise<StudentRowType[]> {
    const { tutorId, status, search, subject, onlyIds, exceptIds, after, limit } = query;
    const { id, name, createdAt, archivedAt } = studentTable;

    return this.db
      .select({ id, name, subject: studentTable.subject, createdAt })
      .from(studentTable)
      .where(
        and(
          eq(studentTable.tutorId, tutorId),
          status === StudentStatus.Archived ? isNotNull(archivedAt) : isNull(archivedAt),
          search ? ilike(name, `%${escapeLike(search)}%`) : undefined,
          subject ? eq(studentTable.subject, subject) : undefined,
          onlyIds && inArray(id, onlyIds),
          exceptIds && notInArray(id, exceptIds),
          after && sql`(${createdAt}, ${id}) < (${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`,
        ),
      )
      .orderBy(desc(createdAt), desc(id))
      .limit(limit);
  }

  async listSubjects(tutorId: string): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ subject: studentTable.subject })
      .from(studentTable)
      .where(and(eq(studentTable.tutorId, tutorId), isNotNull(studentTable.subject)))
      .orderBy(asc(studentTable.subject));
    return rows.flatMap(({ subject }) => subject ?? []);
  }

  async listByUser(userId: string): Promise<StudentType[]> {
    const rows = await this.db
      .select(studentColumns)
      .from(studentTable)
      .where(eq(studentTable.userId, userId))
      .orderBy(asc(studentTable.createdAt), asc(studentTable.id));
    return rows.map(toStudent);
  }
}

export const createStudentTransaction =
  (db: DatabaseType): StudentTransactionType =>
  (work) =>
    db.transaction((tx) => work({ students: new StudentDrizzleRepository(tx) }));

type StudentRecordType = Omit<StudentType, "currency"> & { currency: string };

function toStudent(row: StudentRecordType): StudentType {
  return { ...row, currency: currencySchema.parse(row.currency) };
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, String.raw`\$&`);
}
