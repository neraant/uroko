import type { DatabaseType } from "@workspace/database/client";
import { boardTable, lessonBoardTable } from "@workspace/database/schema/board.schema";
import { groupMemberTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, eq, inArray, isNotNull, isNull, or } from "drizzle-orm";

export const countBoardsOfTutor = (db: DatabaseType, tutorId: string): Promise<number> =>
  db.$count(boardTable, eq(boardTable.tutorId, tutorId));

export const countBoardsOpenToStudents = (db: DatabaseType, studentIds: string[]): Promise<number> => {
  const isMember = and(
    eq(groupMemberTable.groupId, lessonTable.groupId),
    eq(groupMemberTable.studentId, lessonParticipantTable.studentId),
  );
  const openBoards = db
    .select({ id: lessonBoardTable.boardId })
    .from(lessonBoardTable)
    .innerJoin(lessonTable, eq(lessonTable.id, lessonBoardTable.lessonId))
    .innerJoin(lessonParticipantTable, eq(lessonParticipantTable.lessonId, lessonTable.id))
    .leftJoin(groupMemberTable, isMember)
    .where(
      and(
        eq(lessonBoardTable.isOpenToStudents, true),
        inArray(lessonParticipantTable.studentId, studentIds),
        or(isNull(lessonTable.groupId), isNotNull(groupMemberTable.studentId)),
      ),
    );
  return db.$count(boardTable, and(inArray(boardTable.id, openBoards), isNull(boardTable.workId)));
};
