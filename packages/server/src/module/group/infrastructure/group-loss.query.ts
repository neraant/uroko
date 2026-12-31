import type { DatabaseType } from "@workspace/database/client";
import { groupTable } from "@workspace/database/schema/group.schema";
import { eq } from "drizzle-orm";

export const countGroupsOfTutor = (db: DatabaseType, tutorId: string): Promise<number> =>
  db.$count(groupTable, eq(groupTable.tutorId, tutorId));
