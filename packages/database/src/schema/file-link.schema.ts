import { sql } from "drizzle-orm";
import { check, index, pgTable, smallint, text, unique, uuid } from "drizzle-orm/pg-core";
import { createdAt } from "#src/columns";
import { boardTable } from "#src/schema/board.schema";
import { messageTable } from "#src/schema/chat.schema";
import { fileTable } from "#src/schema/file.schema";
import {
  homeworkReviewTable,
  homeworkTable,
  homeworkVersionTable,
  homeworkWorkTable,
} from "#src/schema/homework.schema";
import { lessonTable } from "#src/schema/lesson.schema";
import { profileTable } from "#src/schema/profile.schema";

export const fileLinkTable = pgTable(
  "file_link",
  {
    id: uuid("id").primaryKey(),
    fileId: uuid("file_id")
      .notNull()
      .references(() => fileTable.id, { onDelete: "cascade" }),
    messageId: uuid("message_id").references(() => messageTable.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id").references(() => lessonTable.id, { onDelete: "cascade" }),
    homeworkId: uuid("homework_id").references(() => homeworkTable.id, { onDelete: "cascade" }),
    workId: uuid("work_id").references(() => homeworkWorkTable.id, { onDelete: "cascade" }),
    versionId: uuid("version_id").references(() => homeworkVersionTable.id, { onDelete: "cascade" }),
    reviewId: uuid("review_id").references(() => homeworkReviewTable.id, { onDelete: "cascade" }),
    boardId: uuid("board_id").references(() => boardTable.id, { onDelete: "cascade" }),
    profileUserId: text("profile_user_id")
      .unique("file_link_profile_unique")
      .references(() => profileTable.userId, { onDelete: "cascade" }),
    position: smallint("position").notNull().default(0),
    createdAt,
  },
  (table) => [
    index("file_link_file_id_idx").on(table.fileId),
    unique("file_link_message_file_unique").on(table.messageId, table.fileId),
    unique("file_link_lesson_file_unique").on(table.lessonId, table.fileId),
    unique("file_link_homework_file_unique").on(table.homeworkId, table.fileId),
    unique("file_link_work_file_unique").on(table.workId, table.fileId),
    unique("file_link_version_file_unique").on(table.versionId, table.fileId),
    unique("file_link_review_file_unique").on(table.reviewId, table.fileId),
    unique("file_link_board_file_unique").on(table.boardId, table.fileId),
    check(
      "file_link_target_check",
      sql`num_nonnulls(${table.messageId}, ${table.lessonId}, ${table.homeworkId}, ${table.workId}, ${table.versionId}, ${table.reviewId}, ${table.boardId}, ${table.profileUserId}) = 1`,
    ),
  ],
);
