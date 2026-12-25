import { LessonPeriod, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DbClientType } from "@workspace/database/client";
import { busySlotTable, lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, asc, desc, eq, exists, gt, inArray, lt, lte, ne, sql } from "drizzle-orm";
import type {
  GroupLessonsQueryType,
  LessonRepositoryType,
  LessonSummaryType,
  ListLessonsQueryType,
  OverlapType,
  TimeRangeType,
} from "#src/module/lesson/application/port/lesson.port";
import type { LessonParticipantType, LessonType } from "#src/module/lesson/domain/lesson.entity";

export class LessonDrizzleRepository implements LessonRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert({ participants, ...lesson }: LessonType): Promise<void> {
    await this.db.insert(lessonTable).values(lesson);
    await this.db
      .insert(lessonParticipantTable)
      .values(participants.map((participant) => ({ ...participant, lessonId: lesson.id })));
  }

  async lockGroup(groupId: string): Promise<void> {
    await this.db.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${`lesson-group:${groupId}`}, 0))`);
  }

  async list({ tutorId, studentIds, period, now, after, limit }: ListLessonsQueryType): Promise<LessonSummaryType[]> {
    const { id, startsAt, endsAt, studentId, groupId, topic, format, status } = lessonTable;
    const isUpcoming = period === LessonPeriod.Upcoming;
    const order = isUpcoming ? asc : desc;
    const position = after && sql`(${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`;
    const isAfter = position && sql`(${startsAt}, ${id}) ${sql.raw(isUpcoming ? ">" : "<")} ${position}`;
    const hasStudent =
      studentIds &&
      exists(
        this.db
          .select({ id: lessonParticipantTable.lessonId })
          .from(lessonParticipantTable)
          .where(and(eq(lessonParticipantTable.lessonId, id), inArray(lessonParticipantTable.studentId, studentIds))),
      );

    return this.db
      .select({ id, tutorId: lessonTable.tutorId, studentId, groupId, startsAt, endsAt, topic, format, status })
      .from(lessonTable)
      .where(
        and(
          tutorId === undefined ? undefined : eq(lessonTable.tutorId, tutorId),
          hasStudent,
          isUpcoming ? gt(endsAt, now) : lte(endsAt, now),
          isAfter,
        ),
      )
      .orderBy(order(startsAt), order(id))
      .limit(limit);
  }

  async findOverlaps(tutorId: string, { startsAt, endsAt }: TimeRangeType): Promise<OverlapType[]> {
    const lessons = await this.db
      .select({
        id: lessonTable.id,
        studentId: lessonTable.studentId,
        groupId: lessonTable.groupId,
        startsAt: lessonTable.startsAt,
        endsAt: lessonTable.endsAt,
      })
      .from(lessonTable)
      .where(
        and(
          eq(lessonTable.tutorId, tutorId),
          ne(lessonTable.status, LessonStatus.Cancelled),
          lt(lessonTable.startsAt, endsAt),
          gt(lessonTable.endsAt, startsAt),
        ),
      );
    const busySlots = await this.db
      .select({
        id: busySlotTable.id,
        title: busySlotTable.title,
        startsAt: busySlotTable.startsAt,
        endsAt: busySlotTable.endsAt,
      })
      .from(busySlotTable)
      .where(
        and(eq(busySlotTable.tutorId, tutorId), lt(busySlotTable.startsAt, endsAt), gt(busySlotTable.endsAt, startsAt)),
      );

    return [
      ...lessons.map((lesson) => ({ kind: "lesson" as const, ...lesson })),
      ...busySlots.map((slot) => ({ kind: "busy" as const, ...slot })),
    ].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }

  async findForUpdate(id: string): Promise<Pick<LessonType, "id" | "tutorId" | "status"> | null> {
    const [lesson] = await this.db
      .select({ id: lessonTable.id, tutorId: lessonTable.tutorId, status: lessonTable.status })
      .from(lessonTable)
      .where(eq(lessonTable.id, id))
      .for("update");
    return lesson ?? null;
  }

  async updateTime(id: string, startsAt: Date, endsAt: Date): Promise<void> {
    await this.db.update(lessonTable).set({ startsAt, endsAt }).where(eq(lessonTable.id, id));
  }

  async listUpcomingOfGroupForUpdate({ groupId, after }: GroupLessonsQueryType): Promise<LessonType[]> {
    const lessons = await this.db
      .select({
        id: lessonTable.id,
        tutorId: lessonTable.tutorId,
        studentId: lessonTable.studentId,
        groupId: lessonTable.groupId,
        startsAt: lessonTable.startsAt,
        endsAt: lessonTable.endsAt,
        format: lessonTable.format,
        status: lessonTable.status,
      })
      .from(lessonTable)
      .where(
        and(
          eq(lessonTable.groupId, groupId),
          eq(lessonTable.status, LessonStatus.Scheduled),
          gt(lessonTable.startsAt, after),
        ),
      )
      .orderBy(asc(lessonTable.id))
      .for("update");
    const participants = await this.db
      .select({
        lessonId: lessonParticipantTable.lessonId,
        studentId: lessonParticipantTable.studentId,
        price: lessonParticipantTable.price,
        currency: lessonParticipantTable.currency,
      })
      .from(lessonParticipantTable)
      .where(
        inArray(
          lessonParticipantTable.lessonId,
          lessons.map(({ id }) => id),
        ),
      );

    return lessons.map((lesson) => ({
      ...lesson,
      participants: participants
        .filter(({ lessonId }) => lessonId === lesson.id)
        .map(({ studentId, price, currency }) => ({ studentId, price, currency: currencySchema.parse(currency) })),
    }));
  }

  async addParticipant(lessonIds: string[], participant: LessonParticipantType): Promise<void> {
    if (lessonIds.length > 0) {
      await this.db.insert(lessonParticipantTable).values(lessonIds.map((lessonId) => ({ ...participant, lessonId })));
    }
  }

  async removeParticipant(lessonIds: string[], studentId: string): Promise<void> {
    await this.db
      .delete(lessonParticipantTable)
      .where(and(inArray(lessonParticipantTable.lessonId, lessonIds), eq(lessonParticipantTable.studentId, studentId)));
  }
}
