import { LessonStatus, type LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DbClientType } from "@workspace/database/client";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, asc, count, eq, gt, inArray, isNull, lte, min, or } from "drizzle-orm";
import type { LessonSummaryType } from "#src/module/lesson/application/port/lesson.port";
import type {
  AttendedLessonsQueryType,
  LessonAccessRepositoryType,
  NextLessonType,
  StartingLessonType,
  StartRangeType,
  UpcomingCountType,
} from "#src/module/lesson/application/port/lesson-access.port";
import type { LessonDetailsType, LessonParticipantDetailsType } from "#src/module/lesson/domain/lesson-access";

const isStartingIn = ({ after, until }: StartRangeType) =>
  and(
    eq(lessonTable.status, LessonStatus.Scheduled),
    gt(lessonTable.startsAt, after),
    lte(lessonTable.startsAt, until),
  );

export class LessonAccessDrizzleRepository implements LessonAccessRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async list(ids: string[]): Promise<LessonDetailsType[]> {
    const { id, tutorId, studentId, groupId, startsAt, endsAt, format, status, topic, meetUrl } = lessonTable;
    const { seriesId, summary, cancelReason } = lessonTable;
    const place = { format, meetUrl, seriesId, summary };
    const lessons = await this.db
      .select({ id, tutorId, studentId, groupId, startsAt, endsAt, status, cancelReason, topic, ...place })
      .from(lessonTable)
      .where(inArray(id, ids));
    const participants = await this.listParticipants(ids);
    return lessons.map((lesson) => ({
      ...lesson,
      participants: participants.flatMap(({ lessonId, ...participant }) =>
        lessonId === lesson.id ? [participant] : [],
      ),
    }));
  }

  async listStarting(range: StartRangeType): Promise<StartingLessonType[]> {
    const { id, createdAt, updatedAt } = lessonTable;
    const rows = await this.db
      .select({ id, createdAt, lastEditedAt: updatedAt })
      .from(lessonTable)
      .where(isStartingIn(range));
    const changes = new Map(rows.map(({ id: lessonId, ...times }) => [lessonId, times]));
    return (await this.list([...changes.keys()])).flatMap((lesson) => {
      const times = changes.get(lesson.id);
      return times ? [{ ...lesson, ...times }] : [];
    });
  }

  async findNextStart(range: StartRangeType): Promise<Date | null> {
    const [row] = await this.db
      .select({ startsAt: min(lessonTable.startsAt) })
      .from(lessonTable)
      .where(isStartingIn(range));
    return row?.startsAt ?? null;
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

  async listStatuses(tutorId: string): Promise<LessonStatusType[]> {
    const { status } = lessonTable;
    const rows = await this.db.selectDistinct({ status }).from(lessonTable).where(eq(lessonTable.tutorId, tutorId));
    return rows.map((row) => row.status);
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
          gt(lessonTable.endsAt, after),
        ),
      )
      .orderBy(asc(studentId), asc(lessonTable.startsAt), asc(lessonTable.id));
  }

  async countUpcoming(studentId: string, after: Date): Promise<UpcomingCountType> {
    const [counted] = await this.db
      .select({ all: count(), group: count(lessonTable.groupId) })
      .from(lessonParticipantTable)
      .innerJoin(lessonTable, eq(lessonTable.id, lessonParticipantTable.lessonId))
      .where(
        and(
          eq(lessonParticipantTable.studentId, studentId),
          eq(lessonTable.status, LessonStatus.Scheduled),
          gt(lessonTable.startsAt, after),
        ),
      );
    const { all, group } = counted ?? { all: 0, group: 0 };
    return { individual: all - group, group };
  }

  async findNextScheduled({ studentIds, groupIds, now }: AttendedLessonsQueryType): Promise<LessonSummaryType | null> {
    const { id, tutorId, studentId, groupId, startsAt, endsAt, topic, format, status } = lessonTable;
    const [lesson] = await this.db
      .select({ id, tutorId, studentId, groupId, startsAt, endsAt, topic, format, status })
      .from(lessonParticipantTable)
      .innerJoin(lessonTable, eq(id, lessonParticipantTable.lessonId))
      .where(
        and(
          inArray(lessonParticipantTable.studentId, studentIds),
          or(isNull(groupId), inArray(groupId, groupIds)),
          eq(status, LessonStatus.Scheduled),
          gt(endsAt, now),
        ),
      )
      .orderBy(asc(startsAt), asc(id))
      .limit(1);
    return lesson ?? null;
  }

  private async listParticipants(
    lessonIds: string[],
  ): Promise<(LessonParticipantDetailsType & { lessonId: string })[]> {
    const { lessonId, studentId, price, discount, currency, isPresent, isCharged } = lessonParticipantTable;
    const rows = await this.db
      .select({ lessonId, studentId, price, discount, currency, isPresent, isCharged })
      .from(lessonParticipantTable)
      .where(inArray(lessonId, lessonIds))
      .orderBy(asc(studentId));
    return rows.map((row) => ({ ...row, currency: currencySchema.parse(row.currency) }));
  }
}
