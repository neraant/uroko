import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DbClientType } from "@workspace/database/client";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, asc, eq, gt, inArray } from "drizzle-orm";
import type {
  LessonAccessRepositoryType,
  NextLessonType,
} from "#src/module/lesson/application/port/lesson-access.port";
import type { LessonDetailsType, LessonParticipantDetailsType } from "#src/module/lesson/domain/lesson-access";

export class LessonAccessDrizzleRepository implements LessonAccessRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async find(lessonId: string): Promise<LessonDetailsType | null> {
    const { id, tutorId, studentId, groupId, startsAt, endsAt, format, status, topic, meetUrl } = lessonTable;
    const [lesson] = await this.db
      .select({ id, tutorId, studentId, groupId, startsAt, endsAt, format, status, topic, meetUrl })
      .from(lessonTable)
      .where(eq(id, lessonId));
    return lesson ? { ...lesson, participants: await this.listParticipants(lessonId) } : null;
  }

  async listNotEndedIds(tutorId: string, now: Date): Promise<string[]> {
    const { id, startsAt, endsAt, status } = lessonTable;
    const rows = await this.db
      .select({ id })
      .from(lessonTable)
      .where(and(eq(lessonTable.tutorId, tutorId), eq(status, LessonStatus.Scheduled), gt(endsAt, now)))
      .orderBy(asc(startsAt), asc(id));
    return rows.map((row) => row.id);
  }

  async listNext(studentIds: string[], after: Date): Promise<(NextLessonType & { studentId: string })[]> {
    const { studentId } = lessonParticipantTable;
    return this.db
      .selectDistinctOn([studentId], { studentId, id: lessonTable.id, startsAt: lessonTable.startsAt })
      .from(lessonParticipantTable)
      .innerJoin(lessonTable, eq(lessonTable.id, lessonParticipantTable.lessonId))
      .where(
        and(
          inArray(studentId, studentIds),
          eq(lessonTable.status, LessonStatus.Scheduled),
          gt(lessonTable.startsAt, after),
        ),
      )
      .orderBy(asc(studentId), asc(lessonTable.startsAt), asc(lessonTable.id));
  }

  private async listParticipants(lessonId: string): Promise<LessonParticipantDetailsType[]> {
    const { studentId, price, discount, currency, isPresent, isCharged } = lessonParticipantTable;
    const rows = await this.db
      .select({ studentId, price, discount, currency, isPresent, isCharged })
      .from(lessonParticipantTable)
      .where(eq(lessonParticipantTable.lessonId, lessonId))
      .orderBy(asc(studentId));
    return rows.map((row) => ({ ...row, currency: currencySchema.parse(row.currency) }));
  }
}
