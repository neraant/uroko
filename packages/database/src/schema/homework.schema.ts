import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { bytea, createdAt, moment, updatedAt } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";
import { boardTable } from "#src/schema/board.schema";
import { fileTable } from "#src/schema/file.schema";
import { groupTable } from "#src/schema/group.schema";
import { lessonTable } from "#src/schema/lesson.schema";
import { studentTable } from "#src/schema/student.schema";

export const homeworkWorkStatusEnum = pgEnum("homework_work_status", [
  "assigned",
  "submitted",
  "needs_changes",
  "accepted",
]);
export const homeworkVerdictEnum = pgEnum("homework_verdict", ["needs_changes", "accepted"]);

export const homeworkTable = pgTable(
  "homework",
  {
    id: uuid("id").primaryKey(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    isTemplate: boolean("is_template").notNull().default(false),
    title: text("title").notNull(),
    description: text("description"),
    links: text("links").array().notNull().default([]),
    boardId: uuid("board_id").references(() => boardTable.id, { onDelete: "set null" }),
    groupId: uuid("group_id").references(() => groupTable.id, { onDelete: "set null" }),
    lessonId: uuid("lesson_id").references(() => lessonTable.id, { onDelete: "set null" }),
    dueAt: moment("due_at"),
    assignedAt: moment("assigned_at"),
    changedAt: moment("changed_at"),
    createdAt,
    updatedAt,
  },
  (table) => [
    index("homework_tutor_created_at_idx").on(table.tutorId, table.createdAt),
    index("homework_board_id_idx").on(table.boardId),
    index("homework_group_id_idx").on(table.groupId),
    index("homework_lesson_id_idx").on(table.lessonId),
    index("homework_assigned_due_at_idx")
      .on(table.dueAt)
      .where(sql`${table.assignedAt} IS NOT NULL`),
    check(
      "homework_template_check",
      sql`NOT ${table.isTemplate} OR num_nonnulls(${table.groupId}, ${table.lessonId}, ${table.dueAt}, ${table.assignedAt}) = 0`,
    ),
    check("homework_changed_check", sql`${table.changedAt} IS NULL OR ${table.assignedAt} IS NOT NULL`),
  ],
);

export const homeworkWorkTable = pgTable(
  "homework_work",
  {
    id: uuid("id").primaryKey(),
    homeworkId: uuid("homework_id")
      .notNull()
      .references(() => homeworkTable.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => studentTable.id, { onDelete: "cascade" }),
    status: homeworkWorkStatusEnum("status").notNull().default("assigned"),
    draftText: text("draft_text"),
    submittedAt: moment("submitted_at"),
    createdAt,
    updatedAt,
  },
  (table) => [
    unique("homework_work_homework_student_unique").on(table.homeworkId, table.studentId),
    index("homework_work_student_id_idx").on(table.studentId),
    index("homework_work_submitted_at_idx")
      .on(table.submittedAt)
      .where(sql`${table.status} = 'submitted'`),
    check("homework_work_submitted_check", sql`${table.status} = 'assigned' OR ${table.submittedAt} IS NOT NULL`),
  ],
);

export const homeworkVersionTable = pgTable(
  "homework_version",
  {
    id: uuid("id").primaryKey(),
    workId: uuid("work_id")
      .notNull()
      .references(() => homeworkWorkTable.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    text: text("text"),
    boardState: bytea("board_state"),
    submittedBy: text("submitted_by").references(() => userTable.id, { onDelete: "set null" }),
    submittedAt: moment("submitted_at").notNull(),
  },
  (table) => [
    unique("homework_version_work_number_unique").on(table.workId, table.number),
    index("homework_version_submitted_by_idx").on(table.submittedBy),
    check("homework_version_number_check", sql`${table.number} > 0`),
  ],
);

export const homeworkReviewTable = pgTable(
  "homework_review",
  {
    id: uuid("id").primaryKey(),
    versionId: uuid("version_id")
      .notNull()
      .unique()
      .references(() => homeworkVersionTable.id, { onDelete: "cascade" }),
    reviewedBy: text("reviewed_by").references(() => userTable.id, { onDelete: "set null" }),
    comment: text("comment"),
    grade: text("grade"),
    verdict: homeworkVerdictEnum("verdict"),
    completedAt: moment("completed_at"),
    createdAt,
    updatedAt,
  },
  (table) => [
    index("homework_review_reviewed_by_idx").on(table.reviewedBy),
    check("homework_review_completed_check", sql`num_nonnulls(${table.verdict}, ${table.completedAt}) IN (0, 2)`),
  ],
);

export const homeworkAnnotationTable = pgTable(
  "homework_annotation",
  {
    reviewId: uuid("review_id")
      .notNull()
      .references(() => homeworkReviewTable.id, { onDelete: "cascade" }),
    fileId: uuid("file_id")
      .notNull()
      .references(() => fileTable.id, { onDelete: "cascade" }),
    page: integer("page").notNull().default(1),
    layer: jsonb("layer").notNull(),
    updatedAt,
  },
  (table) => [
    primaryKey({ columns: [table.reviewId, table.fileId, table.page] }),
    index("homework_annotation_file_id_idx").on(table.fileId),
    check("homework_annotation_page_check", sql`${table.page} > 0`),
  ],
);
