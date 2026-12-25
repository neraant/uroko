import { LessonStatus, type OverlapDtoType } from "@workspace/contract/lesson/lesson.schema";
import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DbClientType } from "@workspace/database/client";
import { busySlotTable, lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, asc, eq, gt, inArray, lt, ne } from "drizzle-orm";
import type {
  GroupLessonsQueryType,
  LessonRepositoryType,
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

  async findOverlaps(tutorId: string, { startsAt, endsAt }: TimeRangeType): Promise<OverlapDtoType[]> {
    const lessons = await this.db
      .select({
        id: lessonTable.id,
        title: lessonTable.topic,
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
