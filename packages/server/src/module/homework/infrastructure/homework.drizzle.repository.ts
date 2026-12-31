import { HomeworkView, type HomeworkViewType, HomeworkWorkStatus } from "@workspace/contract/homework/homework.schema";
import type { DbClientType } from "@workspace/database/client";
import {
  homeworkReviewTable,
  homeworkTable,
  homeworkVersionTable,
  homeworkWorkTable,
} from "@workspace/database/schema/homework.schema";
import { and, asc, desc, eq, exists, inArray, isNotNull, isNull, not, sql } from "drizzle-orm";
import {
  type GivenHomeworkType,
  type HomeworkRepositoryType,
  type ListHomeworkQueryType,
  LAST_DUE_DATE,
} from "#src/module/homework/application/port/homework.port";
import type {
  HomeworkType,
  HomeworkWorkType,
  ReviewedVersionType,
  WorkReviewType,
  WorkVersionType,
} from "#src/module/homework/domain/homework.entity";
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

const { submittedAt: queuedAt, id: queuedId } = homeworkWorkTable;
const isQueuedAfter = (after?: KeysetType) =>
  after && sql`(${queuedAt}, ${queuedId}) > (${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`;

const dueOrder = sql`coalesce(${homeworkTable.dueAt}, ${LAST_DUE_DATE.toISOString()}::timestamptz)`;
const isDueAfter = (after?: KeysetType) =>
  after && sql`(${dueOrder}, ${id}) > (${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`;

const toReview = (row: typeof homeworkReviewTable.$inferSelect): WorkReviewType => ({
  id: row.id,
  comment: row.comment ?? "",
  grade: row.grade ?? "",
  verdict: row.verdict,
  completedAt: row.completedAt,
});

const versionColumns = {
  id: homeworkVersionTable.id,
  workId: homeworkVersionTable.workId,
  number: homeworkVersionTable.number,
  text: homeworkVersionTable.text,
  submittedAt: homeworkVersionTable.submittedAt,
};

const currentVersion = sql`${homeworkVersionTable} WHERE ${homeworkVersionTable.workId} = ${homeworkWorkTable.id} AND ${homeworkVersionTable.submittedAt} = ${homeworkWorkTable.submittedAt}`;
const isMarked = sql`${currentVersion} AND ${homeworkVersionTable.text} IS NULL`;
const isReviewed = sql`${currentVersion} AND EXISTS (SELECT 1 FROM ${homeworkReviewTable} WHERE ${homeworkReviewTable.versionId} = ${homeworkVersionTable.id})`;

const workColumns = {
  id: homeworkWorkTable.id,
  homeworkId: homeworkWorkTable.homeworkId,
  studentId: homeworkWorkTable.studentId,
  status: homeworkWorkTable.status,
  submittedAt: homeworkWorkTable.submittedAt,
  createdAt: homeworkWorkTable.createdAt,
  isMarkedByTutor: sql<boolean>`EXISTS (SELECT 1 FROM ${isMarked})`,
  isReviewStarted: sql<boolean>`EXISTS (SELECT 1 FROM ${isReviewed})`,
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

  async listUnfinished(query: {
    studentIds: string[];
    after?: KeysetType;
    limit: number;
  }): Promise<GivenHomeworkType[]> {
    const rows = await this.selectGiven()
      .where(
        and(
          isNotNull(assignedAt),
          inArray(homeworkWorkTable.studentId, query.studentIds),
          inArray(homeworkWorkTable.status, [HomeworkWorkStatus.Assigned, HomeworkWorkStatus.NeedsChanges]),
          isDueAfter(query.after),
        ),
      )
      .orderBy(asc(dueOrder), asc(id))
      .limit(query.limit);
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

  async lock(homeworkId: string): Promise<void> {
    await this.db.select({ id }).from(homeworkTable).where(eq(id, homeworkId)).for("update");
  }

  async findGivenByWork(workId: string): Promise<GivenHomeworkType | null> {
    const [row] = await this.selectGiven().where(and(eq(homeworkWorkTable.id, workId), isNotNull(assignedAt)));
    return row ? { homework: toHomework(row.homework), work: row.work } : null;
  }

  async findGivenByVersion(versionId: string): Promise<GivenHomeworkType | null> {
    const [version] = await this.db
      .select({ workId: homeworkVersionTable.workId })
      .from(homeworkVersionTable)
      .where(eq(homeworkVersionTable.id, versionId));
    return version ? this.findGivenByWork(version.workId) : null;
  }

  async updateWork({ id: workId, status, submittedAt }: Parameters<HomeworkRepositoryType["updateWork"]>[0]) {
    await this.db.update(homeworkWorkTable).set({ status, submittedAt }).where(eq(homeworkWorkTable.id, workId));
  }

  async findDraftText(workId: string): Promise<string> {
    const [row] = await this.db
      .select({ text: homeworkWorkTable.draftText })
      .from(homeworkWorkTable)
      .where(eq(homeworkWorkTable.id, workId));
    return row?.text ?? "";
  }

  async saveDraftText(workId: string, text: string): Promise<void> {
    await this.db
      .update(homeworkWorkTable)
      .set({ draftText: text || null })
      .where(eq(homeworkWorkTable.id, workId));
  }

  async findLatestVersion(workId: string): Promise<Omit<WorkVersionType, "submittedBy"> | null> {
    const [row] = await this.db
      .select(versionColumns)
      .from(homeworkVersionTable)
      .where(eq(homeworkVersionTable.workId, workId))
      .orderBy(desc(homeworkVersionTable.number))
      .limit(1);
    return row ?? null;
  }

  async listToReview(query: { tutorId: string; after?: KeysetType; limit: number }): Promise<GivenHomeworkType[]> {
    const rows = await this.selectGiven()
      .where(
        and(
          eq(tutorId, query.tutorId),
          eq(homeworkWorkTable.status, HomeworkWorkStatus.Submitted),
          isQueuedAfter(query.after),
        ),
      )
      .orderBy(asc(queuedAt), asc(queuedId))
      .limit(query.limit);
    return rows.map(({ homework, work }) => ({ homework: toHomework(homework), work }));
  }

  async listVersions(workId: string): Promise<ReviewedVersionType[]> {
    const rows = await this.db
      .select({ version: versionColumns, review: homeworkReviewTable })
      .from(homeworkVersionTable)
      .leftJoin(homeworkReviewTable, eq(homeworkReviewTable.versionId, homeworkVersionTable.id))
      .where(eq(homeworkVersionTable.workId, workId))
      .orderBy(desc(homeworkVersionTable.number));
    return rows.map(({ version, review }) => ({ ...version, review: review && toReview(review) }));
  }

  async insertReview(review: Parameters<HomeworkRepositoryType["insertReview"]>[0]): Promise<void> {
    await this.db.insert(homeworkReviewTable).values(review);
  }

  async updateReview({ id: reviewId, comment, grade, ...review }: WorkReviewType & { reviewedBy: string }) {
    await this.db
      .update(homeworkReviewTable)
      .set({ ...review, comment: comment || null, grade: grade || null })
      .where(eq(homeworkReviewTable.id, reviewId));
  }

  async findGivenByReview(reviewId: string): ReturnType<HomeworkRepositoryType["findGivenByReview"]> {
    const [review] = await this.db
      .select({ versionId: homeworkReviewTable.versionId, completedAt: homeworkReviewTable.completedAt })
      .from(homeworkReviewTable)
      .where(eq(homeworkReviewTable.id, reviewId));
    const given = review ? await this.findGivenByVersion(review.versionId) : null;
    return review && given ? { ...given, isCompleted: review.completedAt !== null } : null;
  }

  async insertVersion(version: WorkVersionType): Promise<void> {
    await this.db.insert(homeworkVersionTable).values(version);
  }

  async deleteVersion(versionId: string): Promise<void> {
    await this.db.delete(homeworkVersionTable).where(eq(homeworkVersionTable.id, versionId));
  }

  private selectGiven() {
    return this.db
      .select({ homework: homeworkTable, work: workColumns })
      .from(homeworkWorkTable)
      .innerJoin(homeworkTable, eq(id, homeworkWorkTable.homeworkId));
  }
}
