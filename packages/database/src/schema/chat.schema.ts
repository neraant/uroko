import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  check,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, moment } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";
import { groupTable } from "#src/schema/group.schema";
import { studentTable } from "#src/schema/student.schema";

export const chatTable = pgTable(
  "chat",
  {
    id: uuid("id").primaryKey(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .unique()
      .references(() => studentTable.id, { onDelete: "cascade" }),
    groupId: uuid("group_id")
      .unique()
      .references(() => groupTable.id, { onDelete: "cascade" }),
    createdAt,
  },
  (table) => [
    index("chat_tutor_id_idx").on(table.tutorId),
    check("chat_audience_check", sql`num_nonnulls(${table.studentId}, ${table.groupId}) = 1`),
  ],
);

export const chatMemberTable = pgTable(
  "chat_member",
  {
    chatId: uuid("chat_id")
      .notNull()
      .references(() => chatTable.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    lastReadPosition: bigint("last_read_position", { mode: "number" }).notNull().default(0),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.chatId, table.userId] }), index("chat_member_user_id_idx").on(table.userId)],
);

export const messageTable = pgTable(
  "message",
  {
    id: uuid("id").primaryKey(),
    chatId: uuid("chat_id")
      .notNull()
      .references(() => chatTable.id, { onDelete: "cascade" }),
    position: bigint("position", { mode: "number" }).notNull().generatedAlwaysAsIdentity(),
    authorId: text("author_id").references(() => userTable.id, { onDelete: "set null" }),
    text: text("text").notNull(),
    replyToId: uuid("reply_to_id").references((): AnyPgColumn => messageTable.id, { onDelete: "set null" }),
    editedAt: moment("edited_at"),
    deletedAt: moment("deleted_at"),
    pinnedAt: moment("pinned_at"),
    createdAt,
  },
  (table) => [
    unique("message_chat_position_unique").on(table.chatId, table.position),
    index("message_created_at_idx").on(table.createdAt),
    index("message_author_id_idx").on(table.authorId),
    index("message_reply_to_id_idx").on(table.replyToId),
    index("message_pinned_idx")
      .on(table.chatId, table.pinnedAt)
      .where(sql`${table.pinnedAt} IS NOT NULL`),
    index("message_text_trgm_idx").using("gin", table.text.op("gin_trgm_ops")),
    check(
      "message_deleted_check",
      sql`${table.deletedAt} IS NULL OR (${table.text} = '' AND ${table.pinnedAt} IS NULL)`,
    ),
  ],
);

export const messageLinkTable = pgTable(
  "message_link",
  {
    messageId: uuid("message_id")
      .notNull()
      .references(() => messageTable.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    url: text("url").notNull(),
  },
  (table) => [primaryKey({ columns: [table.messageId, table.position] })],
);
