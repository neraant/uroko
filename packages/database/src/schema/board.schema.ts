import { type AnyPgColumn, bigint, boolean, index, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { bytea, createdAt, updatedAt } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";
import { homeworkWorkTable } from "#src/schema/homework.schema";
import { lessonTable } from "#src/schema/lesson.schema";
import { studentTable } from "#src/schema/student.schema";

export const boardTable = pgTable(
  "board",
  {
    id: uuid("id").primaryKey(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    workId: uuid("work_id")
      .unique()
      .references((): AnyPgColumn => homeworkWorkTable.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    isTemplate: boolean("is_template").notNull().default(false),
    isDrawingEnabled: boolean("is_drawing_enabled").notNull().default(true),
    state: bytea("state"),
    createdAt,
    updatedAt,
  },
  (table) => [index("board_tutor_updated_at_idx").on(table.tutorId, table.updatedAt)],
);

export const boardUpdateTable = pgTable(
  "board_update",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    boardId: uuid("board_id")
      .notNull()
      .references(() => boardTable.id, { onDelete: "cascade" }),
    data: bytea("data").notNull(),
    createdAt,
  },
  (table) => [index("board_update_board_id_idx").on(table.boardId, table.id)],
);

export const boardPermissionTable = pgTable(
  "board_permission",
  {
    boardId: uuid("board_id")
      .notNull()
      .references(() => boardTable.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => studentTable.id, { onDelete: "cascade" }),
    canDraw: boolean("can_draw").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.boardId, table.studentId] }),
    index("board_permission_student_id_idx").on(table.studentId),
  ],
);

export const lessonBoardTable = pgTable(
  "lesson_board",
  {
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessonTable.id, { onDelete: "cascade" }),
    boardId: uuid("board_id")
      .notNull()
      .references(() => boardTable.id, { onDelete: "cascade" }),
    isOpenToStudents: boolean("is_open_to_students").notNull().default(false),
    isDrawableAfterLesson: boolean("is_drawable_after_lesson").notNull().default(false),
    createdAt,
  },
  (table) => [
    primaryKey({ columns: [table.lessonId, table.boardId] }),
    index("lesson_board_board_id_idx").on(table.boardId),
  ],
);
