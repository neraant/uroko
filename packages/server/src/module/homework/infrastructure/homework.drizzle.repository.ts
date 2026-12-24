import {
  type HomeworkListItemType,
  HomeworkView,
  type HomeworkViewType,
  HomeworkWorkStatus,
  type HomeworkWorkStatusType,
} from "@workspace/contract/homework/homework.schema";
import type { DatabaseType, DbClientType } from "@workspace/database/client";
import { homeworkTable, homeworkWorkTable } from "@workspace/database/schema/homework.schema";
import { and, count, desc, eq, inArray, isNotNull, isNull, not, sql } from "drizzle-orm";
import type {
  HomeworkRepositoryType,
  HomeworkTransactionType,
  ListHomeworkQueryType,
} from "#src/module/homework/application/port/homework.port";
import type { HomeworkType } from "#src/module/homework/domain/homework.entity";

const { id, tutorId, isTemplate, title, dueAt, assignedAt, createdAt } = homeworkTable;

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
  title: row.title,
  description: description ?? "",
  links: row.links,
  dueAt: row.dueAt,
  assignedAt: row.assignedAt,
  changedAt: row.changedAt,
  createdAt: row.createdAt,
});

const toRow = (homework: HomeworkType) => ({ ...homework, description: homework.description || null });

const noWorks: Record<HomeworkWorkStatusType, number> = {
  [HomeworkWorkStatus.Assigned]: 0,
  [HomeworkWorkStatus.Submitted]: 0,
  [HomeworkWorkStatus.NeedsChanges]: 0,
  [HomeworkWorkStatus.Accepted]: 0,
};

export class HomeworkDrizzleRepository implements HomeworkRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(homework: HomeworkType): Promise<void> {
    await this.db.insert(homeworkTable).values(toRow(homework));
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

  async hasSubmissions(homeworkId: string): Promise<boolean> {
    const { homeworkId: ofHomework, submittedAt } = homeworkWorkTable;
    return (await this.db.$count(homeworkWorkTable, and(eq(ofHomework, homeworkId), isNotNull(submittedAt)))) > 0;
  }

  async list({ tutorId: userId, view, after, limit }: ListHomeworkQueryType): Promise<HomeworkListItemType[]> {
    const isAfter =
      after && sql`(${createdAt}, ${id}) < (${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`;
    const rows = await this.db
      .select({ id, title, dueAt, assignedAt, createdAt })
      .from(homeworkTable)
      .where(and(eq(tutorId, userId), viewFilters[view], isAfter))
      .orderBy(desc(createdAt), desc(id))
      .limit(limit);

    const counts = await this.countWorks(rows.map((row) => row.id));
    return rows.map((row) => ({ ...row, workCounts: { ...noWorks, ...counts.get(row.id) } }));
  }

  private async countWorks(homeworkIds: string[]) {
    const { homeworkId, status } = homeworkWorkTable;
    const rows = await this.db
      .select({ homeworkId, status, total: count() })
      .from(homeworkWorkTable)
      .where(inArray(homeworkId, homeworkIds))
      .groupBy(homeworkId, status);

    const counts = new Map<string, Partial<Record<HomeworkWorkStatusType, number>>>();
    for (const row of rows) {
      counts.set(row.homeworkId, { ...counts.get(row.homeworkId), [row.status]: row.total });
    }
    return counts;
  }
}

export const createHomeworkTransaction =
  (db: DatabaseType): HomeworkTransactionType =>
  (work) =>
    db.transaction((tx) => work({ homework: new HomeworkDrizzleRepository(tx) }));
