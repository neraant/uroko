import type { MarkAttendanceInputType } from "@workspace/contract/lesson/lesson-outcome.schema";
import { LessonStatus, type LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, asc, eq, gt, inArray, lte, min } from "drizzle-orm";
import type {
  LessonOutcomeContextType,
  LessonOutcomeRepositoryType,
  LessonOutcomeTransactionType,
  LessonStateType,
} from "#src/module/lesson/application/port/lesson-outcome.port";

const isScheduled = eq(lessonTable.status, LessonStatus.Scheduled);

export class LessonOutcomeDrizzleRepository implements LessonOutcomeRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async listEndedIds(now: Date): Promise<string[]> {
    const rows = await this.db
      .select({ id: lessonTable.id })
      .from(lessonTable)
      .where(and(isScheduled, lte(lessonTable.endsAt, now)))
      .orderBy(asc(lessonTable.endsAt), asc(lessonTable.id));
    return rows.map(({ id }) => id);
  }

  async findNextEnd(after: Date, until: Date): Promise<Date | null> {
    const [row] = await this.db
      .select({ endsAt: min(lessonTable.endsAt) })
      .from(lessonTable)
      .where(and(isScheduled, gt(lessonTable.endsAt, after), lte(lessonTable.endsAt, until)));
    return row?.endsAt ?? null;
  }

  async completeScheduledEnded(ids: string[], now: Date): Promise<string[]> {
    const rows = await this.db
      .update(lessonTable)
      .set({ status: LessonStatus.Completed })
      .where(and(inArray(lessonTable.id, ids), isScheduled, lte(lessonTable.endsAt, now)))
      .returning({ id: lessonTable.id });
    return rows.map(({ id }) => id);
  }

  async findForUpdate(id: string): Promise<LessonStateType | null> {
    const { tutorId, status, endsAt } = lessonTable;
    const [lesson] = await this.db
      .select({ tutorId, status, endsAt })
      .from(lessonTable)
      .where(eq(lessonTable.id, id))
      .for("update");
    return lesson ?? null;
  }

  async saveStatus(id: string, status: LessonStatusType): Promise<void> {
    await this.db.update(lessonTable).set({ status, cancelReason: null }).where(eq(lessonTable.id, id));
  }

  async chargeEveryone(id: string, isCharged: boolean): Promise<void> {
    await this.db.update(lessonParticipantTable).set({ isCharged }).where(eq(lessonParticipantTable.lessonId, id));
  }

  async saveAttendance({
    id,
    studentId,
    isPresent,
    isCharged,
  }: MarkAttendanceInputType): Promise<"saved" | "not_participant"> {
    const rows = await this.db
      .update(lessonParticipantTable)
      .set({ isPresent, isCharged })
      .where(and(eq(lessonParticipantTable.lessonId, id), eq(lessonParticipantTable.studentId, studentId)))
      .returning({ studentId: lessonParticipantTable.studentId });
    return rows.length > 0 ? "saved" : "not_participant";
  }

  async saveSummary(id: string, summary: string | null): Promise<void> {
    await this.db.update(lessonTable).set({ summary }).where(eq(lessonTable.id, id));
  }
}

type PublishOutcomeType = (
  tx: TransactionType,
  event: Parameters<LessonOutcomeContextType["publish"]>[0],
) => Promise<void>;

export const createLessonOutcomeContext = (
  tx: TransactionType,
  publish: PublishOutcomeType,
): LessonOutcomeContextType => ({
  lessons: new LessonOutcomeDrizzleRepository(tx),
  publish: (event) => publish(tx, event),
});

export const createLessonOutcomeTransaction =
  (db: DatabaseType, publish: PublishOutcomeType): LessonOutcomeTransactionType =>
  (work) =>
    db.transaction((tx) => work(createLessonOutcomeContext(tx, publish)));
