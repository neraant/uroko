import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { lessonParticipantTable, lessonSeriesTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, asc, eq, gt, inArray, isNull, lt, or, type SQL, sql } from "drizzle-orm";
import type {
  LessonSeriesRepositoryType,
  SeriesContextType,
  SeriesTransactionType,
} from "#src/module/lesson/application/port/lesson-series.port";
import type {
  AudienceRefType,
  EditableLessonType,
  LessonSeriesType,
  SeriesLessonType,
} from "#src/module/lesson/domain/lesson-series.entity";

export class LessonSeriesDrizzleRepository implements LessonSeriesRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async save({ audience, recurrence, price, ...series }: LessonSeriesType): Promise<void> {
    const { id, ...changes } = { ...series, ...audience, ...recurrence, ...price };
    await this.db
      .insert(lessonSeriesTable)
      .values({ id, ...changes })
      .onConflictDoUpdate({ target: lessonSeriesTable.id, set: { ...changes, updatedAt: new Date() } });
  }

  async saveLessons(lessons: EditableLessonType[]): Promise<void> {
    if (lessons.length === 0) return;

    await this.db
      .insert(lessonTable)
      .values(lessons.map(({ participants: _, ...lesson }) => lesson))
      .onConflictDoUpdate({
        target: lessonTable.id,
        set: {
          seriesId: sql`excluded.series_id`,
          startsAt: sql`excluded.starts_at`,
          endsAt: sql`excluded.ends_at`,
          format: sql`excluded.format`,
          meetUrl: sql`excluded.meet_url`,
          topic: sql`excluded.topic`,
          updatedAt: new Date(),
        },
      });
    const participants = lessons.flatMap((lesson) =>
      lesson.participants.map((participant) => ({ ...participant, lessonId: lesson.id })),
    );
    if (participants.length === 0) return;

    await this.db
      .insert(lessonParticipantTable)
      .values(participants)
      .onConflictDoUpdate({
        target: [lessonParticipantTable.lessonId, lessonParticipantTable.studentId],
        set: {
          price: sql`excluded.price`,
          currency: sql`excluded.currency`,
          discount: sql`least(${lessonParticipantTable.discount}, excluded.price)`,
        },
      });
  }

  async cancelLessons(ids: string[], { reason, isCharged }: { reason: string | null; isCharged: boolean }) {
    await this.db
      .update(lessonTable)
      .set({ status: LessonStatus.Cancelled, cancelReason: reason, updatedAt: new Date() })
      .where(inArray(lessonTable.id, ids));
    await this.db
      .update(lessonParticipantTable)
      .set({ isCharged })
      .where(inArray(lessonParticipantTable.lessonId, ids));
  }

  async lockGroup(groupId: string): Promise<void> {
    await this.db.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${`lesson-group:${groupId}`}, 0))`);
  }

  async findForUpdate(id: string): Promise<LessonSeriesType | null> {
    const [row] = await this.db.select().from(lessonSeriesTable).where(eq(lessonSeriesTable.id, id)).for("update");
    return row ? toSeries(row) : null;
  }

  async listFollowing(series: LessonSeriesType, fromDate: string): Promise<LessonSeriesType[]> {
    const { audience, recurrence, startTime, timeZone } = series;
    const rows = await this.db
      .select()
      .from(lessonSeriesTable)
      .where(
        and(
          eq(lessonSeriesTable.tutorId, series.tutorId),
          audience.studentId === null
            ? eq(lessonSeriesTable.groupId, audience.groupId)
            : eq(lessonSeriesTable.studentId, audience.studentId),
          eq(lessonSeriesTable.timeZone, timeZone),
          eq(lessonSeriesTable.intervalWeeks, recurrence.intervalWeeks),
        ),
      )
      .orderBy(asc(lessonSeriesTable.id));
    return rows
      .map(toSeries)
      .filter(
        (candidate) =>
          candidate.id !== series.id &&
          candidate.recurrence.startDate >= fromDate &&
          candidate.startTime === startTime &&
          sameWeekdays(candidate.recurrence.isoWeekdays, recurrence.isoWeekdays),
      );
  }

  async findIdsToExtend(horizon: string): Promise<string[]> {
    const { id, generatedUntil, endDate, occurrenceCount } = lessonSeriesTable;
    const lessonCount = this.db.$count(lessonTable, eq(lessonTable.seriesId, id));
    const rows = await this.db
      .select({ id })
      .from(lessonSeriesTable)
      .where(
        and(
          lt(generatedUntil, horizon),
          or(isNull(endDate), gt(endDate, generatedUntil)),
          or(isNull(occurrenceCount), gt(occurrenceCount, lessonCount)),
        ),
      )
      .orderBy(asc(generatedUntil), asc(id));
    return rows.map((row) => row.id);
  }

  async findLesson(
    tutorId: string,
    lessonId: string,
  ): Promise<{ seriesId: string | null; seriesDate: string | null } | null> {
    const [lesson] = await this.db
      .select({ seriesId: lessonTable.seriesId, seriesDate: lessonTable.seriesDate })
      .from(lessonTable)
      .where(and(eq(lessonTable.id, lessonId), eq(lessonTable.tutorId, tutorId)));
    return lesson ?? null;
  }

  async findLessonForUpdate(lessonId: string): Promise<EditableLessonType | null> {
    const [lesson] = await this.selectLessonsForUpdate(eq(lessonTable.id, lessonId));
    return lesson ?? null;
  }

  async listLessonsForUpdate(seriesId: string): Promise<SeriesLessonType[]> {
    const lessons = await this.selectLessonsForUpdate(eq(lessonTable.seriesId, seriesId));
    return lessons.filter((lesson): lesson is SeriesLessonType => lesson.seriesId !== null);
  }

  async listOfStudentForUpdate(studentId: string): Promise<LessonSeriesType[]> {
    const rows = await this.db
      .select()
      .from(lessonSeriesTable)
      .where(eq(lessonSeriesTable.studentId, studentId))
      .orderBy(asc(lessonSeriesTable.id))
      .for("update");
    return rows.map(toSeries);
  }

  async listUpcomingOfStudentForUpdate(studentId: string, after: Date): Promise<EditableLessonType[]> {
    return this.selectLessonsForUpdate(
      and(
        eq(lessonTable.studentId, studentId),
        eq(lessonTable.status, LessonStatus.Scheduled),
        gt(lessonTable.startsAt, after),
      ),
    );
  }

  private async selectLessonsForUpdate(condition: SQL | undefined): Promise<EditableLessonType[]> {
    const rows = await this.db.select().from(lessonTable).where(condition).orderBy(asc(lessonTable.id)).for("update");
    const participants = await this.db
      .select()
      .from(lessonParticipantTable)
      .where(
        inArray(
          lessonParticipantTable.lessonId,
          rows.map(({ id }) => id),
        ),
      );

    return rows.map(
      ({ plan: _plan, summary: _summary, cancelReason: _reason, createdAt: _c, updatedAt: _u, ...row }) => {
        const lesson = {
          ...row,
          participants: participants
            .filter(({ lessonId }) => lessonId === row.id)
            .map(({ studentId, price, currency }) => ({ studentId, price, currency: currencySchema.parse(currency) })),
        };
        const { seriesId, seriesDate } = row;
        return seriesId !== null && seriesDate !== null
          ? { ...lesson, seriesId, seriesDate }
          : { ...lesson, seriesId: null, seriesDate: null };
      },
    );
  }
}

export const createSeriesTransaction =
  (db: DatabaseType, bindTo: (tx: TransactionType) => Omit<SeriesContextType, "series">): SeriesTransactionType =>
  (work) =>
    db.transaction((tx) => work({ ...bindTo(tx), series: new LessonSeriesDrizzleRepository(tx) }));

function toSeries(row: typeof lessonSeriesTable.$inferSelect): LessonSeriesType {
  const { studentId, groupId, startDate, isoWeekdays, intervalWeeks, endDate, occurrenceCount, ...series } = row;
  const { price, currency, startTime, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = series;
  return {
    ...rest,
    audience: { studentId, groupId } as AudienceRefType,
    recurrence: { startDate, isoWeekdays, intervalWeeks, endDate, occurrenceCount },
    startTime: startTime.slice(0, "00:00".length),
    price: { price, currency: currencySchema.parse(currency) },
  };
}

const sameWeekdays = (left: number[], right: number[]): boolean =>
  left.length === right.length &&
  left.toSorted((a, b) => a - b).every((day, index) => day === right.toSorted((a, b) => a - b)[index]);
