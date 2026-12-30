import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import {
  boardPermissionTable,
  boardTable,
  boardUpdateTable,
  lessonBoardTable,
} from "@workspace/database/schema/board.schema";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";
import type {
  BoardCompactionRepositoryType,
  BoardImageTransactionType,
  BoardRepositoryType,
  BoardTransactionType,
} from "#src/module/board/application/port/board.port";
import type { BoardInLessonType, BoardType } from "#src/module/board/domain/board.entity";
import type { BoardSizeType } from "#src/module/board/domain/board-size";
import { BoardErrors } from "#src/module/board/domain/board.error";
import { isForeignKeyViolation } from "#src/shared/database/query-error";
import type { FilePortType } from "#src/shared/file/file.port";

export class BoardDrizzleRepository implements BoardRepositoryType, BoardCompactionRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(board: Pick<BoardType, "id" | "tutorId" | "name">): Promise<void> {
    await this.db.insert(boardTable).values(board);
  }

  async findById(id: string): Promise<BoardType | null> {
    const { tutorId, workId, name, isDrawingEnabled } = boardTable;
    const [board] = await this.db
      .select({ id: boardTable.id, tutorId, workId, name, isDrawingEnabled })
      .from(boardTable)
      .where(eq(boardTable.id, id));
    return board ?? null;
  }

  async listOpenInLessons(id: string): Promise<BoardInLessonType[]> {
    const { boardId, lessonId, isDrawableAfterLesson, isOpenToStudents } = lessonBoardTable;
    return this.db
      .select({ lessonId, isDrawableAfterLesson })
      .from(lessonBoardTable)
      .where(and(eq(boardId, id), eq(isOpenToStudents, true)));
  }

  async findCanDraw(id: string, studentId: string): Promise<boolean | null> {
    const { boardId, canDraw } = boardPermissionTable;
    const [permission] = await this.db
      .select({ canDraw })
      .from(boardPermissionTable)
      .where(and(eq(boardId, id), eq(boardPermissionTable.studentId, studentId)));
    return permission?.canDraw ?? null;
  }

  // One statement: between two of them a compaction could move changes from the log to the state.
  async listChanges(id: string): Promise<Uint8Array[]> {
    const rows = await unionAll(
      this.db
        .select({ data: sql<Uint8Array>`${boardTable.state}` })
        .from(boardTable)
        .where(and(eq(boardTable.id, id), isNotNull(boardTable.state))),
      this.db
        .select({ data: sql<Uint8Array>`${boardUpdateTable.data}` })
        .from(boardUpdateTable)
        .where(eq(boardUpdateTable.boardId, id)),
    );
    return rows.map(({ data }) => data);
  }

  async measure(id: string): Promise<BoardSizeType> {
    const [size] = await this.db
      .select({
        stateBytes: sql`coalesce(octet_length(${boardTable.state}), 0)`.mapWith(Number),
        logRows: sql`count(${boardUpdateTable.id})`.mapWith(Number),
        logBytes: sql`coalesce(sum(octet_length(${boardUpdateTable.data})), 0)`.mapWith(Number),
      })
      .from(boardTable)
      .leftJoin(boardUpdateTable, eq(boardUpdateTable.boardId, boardTable.id))
      .where(eq(boardTable.id, id))
      .groupBy(boardTable.id);
    return size ?? { stateBytes: 0, logRows: 0, logBytes: 0 };
  }

  async appendChange(id: string, change: Uint8Array): Promise<void> {
    await this.db
      .insert(boardUpdateTable)
      .values({ boardId: id, data: change })
      .catch((err: unknown) => {
        throw isForeignKeyViolation(err) ? BoardErrors.notFound() : err;
      });
  }

  // Unlike FOR UPDATE, this lock lets other participants add changes at the same time.
  async lock(id: string, { skipLocked }: { skipLocked: boolean }): Promise<boolean> {
    const rows = await this.db
      .select({ id: boardTable.id })
      .from(boardTable)
      .where(eq(boardTable.id, id))
      .for("no key update", skipLocked ? { skipLocked } : {});
    return rows.length > 0;
  }

  async findState(id: string): Promise<Uint8Array | null> {
    const [board] = await this.db.select({ state: boardTable.state }).from(boardTable).where(eq(boardTable.id, id));
    return board?.state ?? null;
  }

  async takeLog(id: string): Promise<Uint8Array[]> {
    const rows = await this.db
      .delete(boardUpdateTable)
      .where(eq(boardUpdateTable.boardId, id))
      .returning({ data: boardUpdateTable.data });
    return rows.map(({ data }) => data);
  }

  async saveState(id: string, state: Uint8Array): Promise<void> {
    await this.db.update(boardTable).set({ state }).where(eq(boardTable.id, id));
  }
}

export const createBoardTransaction =
  (db: DatabaseType): BoardTransactionType =>
  (work) =>
    db.transaction((tx) => work({ boards: new BoardDrizzleRepository(tx) }));

export const createBoardImageTransaction =
  (db: DatabaseType, bindFiles: (tx: TransactionType) => FilePortType): BoardImageTransactionType =>
  (work) =>
    db.transaction((tx) => work({ boards: new BoardDrizzleRepository(tx), files: bindFiles(tx) }));
