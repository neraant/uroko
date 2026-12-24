import { sql } from "drizzle-orm";
import { boolean, index, jsonb, pgTable, primaryKey, text, unique, uuid } from "drizzle-orm/pg-core";
import { createdAt, moment } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";
import { studentTable } from "#src/schema/student.schema";

export const notificationTable = pgTable(
  "notification",
  {
    id: uuid("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    studentId: uuid("student_id").references(() => studentTable.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    data: jsonb("data").notNull(),
    uniqueKey: text("unique_key").notNull(),
    readAt: moment("read_at"),
    createdAt,
  },
  (table) => [
    unique("notification_user_key_unique").on(table.userId, table.uniqueKey),
    index("notification_user_created_at_idx").on(table.userId, table.createdAt, table.id),
    index("notification_student_id_idx").on(table.studentId),
    index("notification_unread_idx")
      .on(table.userId)
      .where(sql`${table.readAt} IS NULL`),
  ],
);

export const notificationPreferenceTable = pgTable(
  "notification_preference",
  {
    userId: text("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    isEmailEnabled: boolean("is_email_enabled").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.type] })],
);
