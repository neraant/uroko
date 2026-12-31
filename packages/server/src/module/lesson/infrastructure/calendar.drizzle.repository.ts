import type { DbClientType } from "@workspace/database/client";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, asc, eq, gt, inArray, lt } from "drizzle-orm";
import type {
  CalendarLessonType,
  CalendarQueryType,
  CalendarRepositoryType,
} from "#src/module/lesson/application/port/calendar.port";

export class CalendarDrizzleRepository implements CalendarRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async listLessons({
    owner,
    studentId: filterStudentId,
    groupId: filterGroupId,
    ...range
  }: CalendarQueryType): Promise<CalendarLessonType[]> {
    const { id, tutorId, studentId, groupId, startsAt, endsAt, format, meetUrl, status, topic } = lessonTable;
    const isOwn = "tutorId" in owner ? eq(tutorId, owner.tutorId) : this.hasParticipant(owner.studentIds);

    return this.db
      .select({ id, tutorId, studentId, groupId, startsAt, endsAt, format, meetUrl, status, topic })
      .from(lessonTable)
      .where(
        and(
          isOwn,
          lt(startsAt, range.endsAt),
          gt(endsAt, range.startsAt),
          filterStudentId ? this.hasParticipant([filterStudentId]) : undefined,
          filterGroupId ? eq(groupId, filterGroupId) : undefined,
        ),
      )
      .orderBy(asc(startsAt), asc(id));
  }

  private hasParticipant(studentIds: string[]) {
    const { lessonId, studentId } = lessonParticipantTable;
    return inArray(
      lessonTable.id,
      this.db.select({ lessonId }).from(lessonParticipantTable).where(inArray(studentId, studentIds)),
    );
  }
}
