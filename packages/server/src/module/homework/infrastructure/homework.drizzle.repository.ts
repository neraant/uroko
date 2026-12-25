import { HomeworkView, type HomeworkViewType } from "@workspace/contract/homework/homework.schema";
import type { DbClientType } from "@workspace/database/client";
import { homeworkTable, homeworkWorkTable } from "@workspace/database/schema/homework.schema";
import { and, desc, eq, exists, inArray, isNotNull, isNull, not, sql } from "drizzle-orm";
import type {
  GivenHomeworkType,
  HomeworkRepositoryType,
  ListHomeworkQueryType,
} from "#src/module/homework/application/port/homework.port";
import type { HomeworkType, HomeworkWorkType } from "#src/module/homework/domain/homework.entity";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

const { id, tutorId, isTemplate, assignedAt, createdAt, lessonId } = homeworkTable;

const viewFilters = {
  [HomeworkView.Template]: eq(isTemplate, true),
  [HomeworkView.Draft]: and(not(isTemplate), isNull(assignedAt)),
  [HomeworkView.Assigned]: isNotNull(assignedAt),
} satisfies Record<HomeworkViewType, unknown>;

const isOfTutor = (homeworkId: string, userId: string) => and(eq(id, homeworkId), eq(tutorId, userId));

const toHomework = ({ description, ...row }: typeof homeworkTable.$inferSelect): HomeworkType => ({
  id: row.id,
  tutorId: row.tutorId,
  isTemplate: row.isTemplate,
  groupId: row.groupId,
  lessonId: row.lessonId,
  title: row.title,
  description: description ?? "",
  links: row.links,
  dueAt: row.dueAt,
  assignedAt: row.assignedAt,
  changedAt: row.changedAt,
  createdAt: row.createdAt,
});

const toRow = (homework: HomeworkType) => ({ ...homework, description: homework.description || null });

const isAfter = (after?: KeysetType) =>
  after && sql`(${createdAt}, ${id}) < (${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`;

const workColumns = {
  id: homeworkWorkTable.id,
  homeworkId: homeworkWorkTable.homeworkId,
  studentId: homeworkWorkTable.studentId,
  status: homeworkWorkTable.status,
  submittedAt: homeworkWorkTable.submittedAt,
  createdAt: homeworkWorkTable.createdAt,
};

export class HomeworkDrizzleRepository implements HomeworkRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(homework: HomeworkType): Promise<void> {
    await this.db.insert(homeworkTable).values(toRow(homework));
  }

  async find(homeworkId: string): Promise<HomeworkType | null> {
    const [row] = await this.db.select().from(homeworkTable).where(eq(id, homeworkId));
    return row ? toHomework(row) : null;
  }

  async findOfTutor(homeworkId: string, userId: string): Promise<HomeworkType | null> {
    const [row] = await this.db.select().from(homeworkTable).where(isOfTutor(homeworkId, userId));
    return row ? toHomework(row) : null;
  }

  async findOfTutorForUpdate(homeworkId: string, userId: string): Promise<HomeworkType | null> {
    const [row] = await this.db.select().from(homeworkTable).where(isOfTutor(homeworkId, userId)).for("update");
    return row ? toHomework(row) : null;
  }

  async update(homework: HomeworkType): Promise<void> {
    await this.db.update(homeworkTable).set(toRow(homework)).where(eq(id, homework.id));
  }

  async delete(homeworkId: string): Promise<void> {
    await this.db.delete(homeworkTable).where(eq(id, homeworkId));
  }

  async list({ after, limit, ...query }: ListHomeworkQueryType): Promise<HomeworkType[]> {
    const isForStudent =
      query.studentId &&
      exists(
        this.db
          .select({ id: homeworkWorkTable.id })
          .from(homeworkWorkTable)
          .where(and(eq(homeworkWorkTable.homeworkId, id), eq(homeworkWorkTable.studentId, query.studentId))),
      );
    const rows = await this.db
      .select()
      .from(homeworkTable)
      .where(
        and(
          eq(tutorId, query.tutorId),
          viewFilters[query.view],
          query.lessonId ? eq(lessonId, query.lessonId) : undefined,
          isForStudent || undefined,
          isAfter(after),
        ),
      )
      .orderBy(desc(createdAt), desc(id))
      .limit(limit);
    return rows.map(toHomework);
  }

  async listGiven(query: {
    studentIds: string[];
    lessonId?: string;
    after?: KeysetType;
    limit: number;
  }): Promise<GivenHomeworkType[]> {
    const { studentIds, lessonId: forLesson, after, limit } = query;
    const rows = await this.selectGiven()
      .where(
        and(
          isNotNull(assignedAt),
          inArray(homeworkWorkTable.studentId, studentIds),
          forLesson ? eq(lessonId, forLesson) : undefined,
          isAfter(after),
        ),
      )
      .orderBy(desc(createdAt), desc(id))
      .limit(limit);
    return rows.map(({ homework, work }) => ({ homework: toHomework(homework), work }));
  }

  async findGiven(homeworkId: string, studentIds: string[]): Promise<GivenHomeworkType | null> {
    const [row] = await this.selectGiven().where(
      and(eq(id, homeworkId), isNotNull(assignedAt), inArray(homeworkWorkTable.studentId, studentIds)),
    );
    return row ? { homework: toHomework(row.homework), work: row.work } : null;
  }

  async listWorks(homeworkIds: string[]): Promise<HomeworkWorkType[]> {
    return this.db
      .select(workColumns)
      .from(homeworkWorkTable)
      .where(inArray(homeworkWorkTable.homeworkId, homeworkIds));
  }

  async insertWorks(works: Pick<HomeworkWorkType, "id" | "homeworkId" | "studentId">[]): Promise<void> {
    if (works.length > 0) {
      const createdAt = new Date();
      await this.db.insert(homeworkWorkTable).values(works.map((work) => ({ ...work, createdAt })));
    }
  }

  async deleteWorks(ids: string[]): Promise<void> {
    await this.db.delete(homeworkWorkTable).where(inArray(homeworkWorkTable.id, ids));
  }

  private selectGiven() {
    return this.db
      .select({ homework: homeworkTable, work: workColumns })
      .from(homeworkWorkTable)
      .innerJoin(homeworkTable, eq(id, homeworkWorkTable.homeworkId));
  }
}
