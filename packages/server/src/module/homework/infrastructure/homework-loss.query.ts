import type { DatabaseType } from "@workspace/database/client";
import { homeworkTable, homeworkWorkTable } from "@workspace/database/schema/homework.schema";
import { and, eq, inArray, isNotNull } from "drizzle-orm";

export const countHomeworkOfTutor = (db: DatabaseType, tutorId: string): Promise<number> =>
  db.$count(homeworkTable, eq(homeworkTable.tutorId, tutorId));

export const countHomeworkOfStudents = (db: DatabaseType, studentIds: string[]): Promise<number> => {
  const assigned = db.select({ id: homeworkTable.id }).from(homeworkTable).where(isNotNull(homeworkTable.assignedAt));
  return db.$count(
    homeworkWorkTable,
    and(inArray(homeworkWorkTable.studentId, studentIds), inArray(homeworkWorkTable.homeworkId, assigned)),
  );
};
