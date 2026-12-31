import type { DatabaseType } from "@workspace/database/client";
import { studentTable } from "@workspace/database/schema/student.schema";
import { eq } from "drizzle-orm";

export const countStudentsOfTutor = (db: DatabaseType, tutorId: string): Promise<number> =>
  db.$count(studentTable, eq(studentTable.tutorId, tutorId));
