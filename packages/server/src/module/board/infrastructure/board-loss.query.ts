import type { DatabaseType } from "@workspace/database/client";
import { boardTable } from "@workspace/database/schema/board.schema";
import { eq } from "drizzle-orm";

export const countBoardsOfTutor = (db: DatabaseType, tutorId: string): Promise<number> =>
  db.$count(boardTable, eq(boardTable.tutorId, tutorId));
