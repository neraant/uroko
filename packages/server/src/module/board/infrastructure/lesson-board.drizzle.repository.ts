import type { LessonBoardInputType, UpdateLessonBoardInputType } from "@workspace/contract/board/lesson-board.schema";
import type { DbClientType } from "@workspace/database/client";
import { boardPermissionTable, boardTable, lessonBoardTable } from "@workspace/database/schema/board.schema";
import { and, asc, eq } from "drizzle-orm";
import type { DrawingPermissionType, LessonBoardRepositoryType } from "#src/module/board/application/port/board.port";
import type { LessonBoardType } from "#src/module/board/domain/board.entity";
import { BoardErrors } from "#src/module/board/domain/board.error";
import { isForeignKeyViolation } from "#src/shared/database/query-error";

const isLink = ({ id, lessonId }: LessonBoardInputType) =>
  and(eq(lessonBoardTable.lessonId, lessonId), eq(lessonBoardTable.boardId, id));

export class LessonBoardDrizzleRepository implements LessonBoardRepositoryType {
  constructor(protected readonly db: DbClientType) {}

  async listOfLesson(lessonId: string): Promise<LessonBoardType[]> {
    const { id, name, isDrawingEnabled } = boardTable;
    const { isOpenToStudents, isDrawableAfterLesson, createdAt } = lessonBoardTable;
    return this.db
      .select({ id, name, isOpenToStudents, isDrawableAfterLesson, isDrawingEnabled })
      .from(lessonBoardTable)
      .innerJoin(boardTable, eq(id, lessonBoardTable.boardId))
      .where(eq(lessonBoardTable.lessonId, lessonId))
      .orderBy(asc(createdAt), asc(id));
  }

  async listLessonIds(boardId: string): Promise<string[]> {
    const rows = await this.db
      .select({ lessonId: lessonBoardTable.lessonId })
      .from(lessonBoardTable)
      .where(eq(lessonBoardTable.boardId, boardId));
    return rows.map(({ lessonId }) => lessonId);
  }

  async attach({ id, lessonId }: LessonBoardInputType): Promise<void> {
    await this.db
      .insert(lessonBoardTable)
      .values({ lessonId, boardId: id })
      .onConflictDoNothing()
      .catch((err: unknown) => {
        throw isForeignKeyViolation(err) ? BoardErrors.notFound() : err;
      });
  }

  async updateInLesson({ id, lessonId, ...changes }: UpdateLessonBoardInputType): Promise<boolean> {
    const rows = await this.db
      .update(lessonBoardTable)
      .set(changes)
      .where(isLink({ id, lessonId }))
      .returning({ lessonId: lessonBoardTable.lessonId });
    return rows.length > 0;
  }

  async detach(link: LessonBoardInputType): Promise<boolean> {
    const rows = await this.db
      .delete(lessonBoardTable)
      .where(isLink(link))
      .returning({ lessonId: lessonBoardTable.lessonId });
    return rows.length > 0;
  }

  async listPermissions(boardId: string): Promise<Map<string, boolean>> {
    const { studentId, canDraw } = boardPermissionTable;
    const rows = await this.db
      .select({ studentId, canDraw })
      .from(boardPermissionTable)
      .where(eq(boardPermissionTable.boardId, boardId));
    return new Map(rows.map((row) => [row.studentId, row.canDraw]));
  }

  async saveDrawingForEveryone(boardId: string, isDrawingEnabled: boolean): Promise<void> {
    await this.db.update(boardTable).set({ isDrawingEnabled }).where(eq(boardTable.id, boardId));
    await this.db.delete(boardPermissionTable).where(eq(boardPermissionTable.boardId, boardId));
  }

  async savePermission(boardId: string, { studentId, canDraw }: DrawingPermissionType): Promise<void> {
    await this.db
      .insert(boardPermissionTable)
      .values({ boardId, studentId, canDraw })
      .onConflictDoUpdate({
        target: [boardPermissionTable.boardId, boardPermissionTable.studentId],
        set: { canDraw },
      });
  }

  async listBoardIds(lessonId: string): Promise<string[]> {
    const rows = await this.db
      .select({ boardId: lessonBoardTable.boardId })
      .from(lessonBoardTable)
      .where(eq(lessonBoardTable.lessonId, lessonId));
    return rows.map(({ boardId }) => boardId);
  }
}
