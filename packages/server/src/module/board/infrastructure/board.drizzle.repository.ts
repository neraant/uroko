import { BoardKind, type BoardListItemType } from "@workspace/contract/board/board.schema";
import type { DatabaseType, TransactionType } from "@workspace/database/client";
import {
  boardPermissionTable,
  boardTable,
  boardUpdateTable,
  lessonBoardTable,
} from "@workspace/database/schema/board.schema";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";
import type {
  BoardCompactionRepositoryType,
  BoardCopyTransactionType,
  BoardCreationTransactionType,
  BoardDrawingTransactionType,
  BoardImageTransactionType,
  BoardLibraryRepositoryType,
  BoardRepositoryType,
  BoardTransactionType,
  ListBoardsQueryType,
  NewBoardType,
} from "#src/module/board/application/port/board.port";
import { LessonBoardDrizzleRepository } from "#src/module/board/infrastructure/lesson-board.drizzle.repository";
import type { BoardInLessonType, BoardType } from "#src/module/board/domain/board.entity";
import type { BoardSizeType } from "#src/module/board/domain/board-size";
import { BoardErrors } from "#src/module/board/domain/board.error";
import { isForeignKeyViolation } from "#src/shared/database/query-error";
import type { FilePortType } from "#src/shared/file/file.port";

type OwnBoardType = Pick<BoardType, "id" | "tutorId">;

const isInLibrary = (tutorId: string) => and(eq(boardTable.tutorId, tutorId), isNull(boardTable.workId));
const isOwn = ({ id, tutorId }: OwnBoardType) => and(eq(boardTable.id, id), isInLibrary(tutorId));

export class BoardDrizzleRepository
  extends LessonBoardDrizzleRepository
  implements BoardRepositoryType, BoardCompactionRepositoryType, BoardLibraryRepositoryType
{
  async insert({ kind, ...board }: NewBoardType): Promise<void> {
    await this.db.insert(boardTable).values({ ...board, isTemplate: kind === BoardKind.Template });
  }

  async listByTutor({ tutorId, kind, after, limit }: ListBoardsQueryType): Promise<BoardListItemType[]> {
    const { id, name, updatedAt } = boardTable;
    const lastChange = this.db
      .select({ createdAt: boardUpdateTable.createdAt })
      .from(boardUpdateTable)
      .where(eq(boardUpdateTable.boardId, id))
      .orderBy(desc(boardUpdateTable.id))
      .limit(1);
    const changedAt = sql`greatest(${updatedAt}, (${lastChange}))`.mapWith(updatedAt);

    const lessonCount = this.db.$count(lessonBoardTable, eq(lessonBoardTable.boardId, id));

    const rows = await this.db
      .select({ id, name, changedAt, lessonCount })
      .from(boardTable)
      .where(
        and(
          isInLibrary(tutorId),
          eq(boardTable.isTemplate, kind === BoardKind.Template),
          after && sql`(${changedAt}, ${id}) < (${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`,
        ),
      )
      .orderBy(desc(changedAt), desc(id))
      .limit(limit);
    return rows.map((row) => ({ ...row, kind }));
  }

  async rename({ name, ...board }: OwnBoardType & Pick<BoardType, "name">): Promise<boolean> {
    const rows = await this.db.update(boardTable).set({ name }).where(isOwn(board)).returning({ id: boardTable.id });
    return rows.length > 0;
  }

  async delete(board: OwnBoardType): Promise<boolean> {
    const rows = await this.db.delete(boardTable).where(isOwn(board)).returning({ id: boardTable.id });
    return rows.length > 0;
  }

  async lockOfTutor(board: OwnBoardType): Promise<boolean> {
    const rows = await this.db.select({ id: boardTable.id }).from(boardTable).where(isOwn(board)).for("no key update");
    return rows.length > 0;
  }

  async findById(id: string): Promise<BoardType | null> {
    const { tutorId, workId, name, isDrawingEnabled } = boardTable;
    const [row] = await this.db
      .select({ id: boardTable.id, tutorId, workId, name, isDrawingEnabled, isTemplate: boardTable.isTemplate })
      .from(boardTable)
      .where(eq(boardTable.id, id));
    if (!row) {
      return null;
    }
    const { isTemplate, ...board } = row;
    return { ...board, kind: isTemplate ? BoardKind.Template : BoardKind.Board };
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

export const createBoardChangeTransaction =
  (db: DatabaseType): BoardCreationTransactionType & BoardDrawingTransactionType =>
  (work) =>
    db.transaction((tx) => work({ boards: new BoardDrizzleRepository(tx) }));

export const createBoardImageTransaction =
  (db: DatabaseType, bindFiles: (tx: TransactionType) => FilePortType): BoardImageTransactionType =>
  (work) =>
    db.transaction((tx) => work({ boards: new BoardDrizzleRepository(tx), files: bindFiles(tx) }));

export const createBoardCopyTransaction =
  (db: DatabaseType, bindFiles: (tx: TransactionType) => FilePortType): BoardCopyTransactionType =>
  (work) =>
    db.transaction((tx) => work({ boards: new BoardDrizzleRepository(tx), files: bindFiles(tx) }));
