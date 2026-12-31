import type { DatabaseType } from "@workspace/database/client";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { eq, inArray } from "drizzle-orm";

export const countLessonsOfTutor = (db: DatabaseType, tutorId: string): Promise<number> =>
  db.$count(lessonTable, eq(lessonTable.tutorId, tutorId));

export const countLessonsOfStudents = (db: DatabaseType, studentIds: string[]): Promise<number> =>
  db.$count(lessonParticipantTable, inArray(lessonParticipantTable.studentId, studentIds));
