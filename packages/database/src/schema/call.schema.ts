import { sql } from "drizzle-orm";
import { check, index, pgTable, primaryKey, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, moment } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";
import { lessonTable } from "#src/schema/lesson.schema";

export const callSessionTable = pgTable(
  "call_session",
  {
    id: uuid("id").primaryKey(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessonTable.id, { onDelete: "cascade" }),
    startedAt: moment("started_at").notNull().defaultNow(),
    tutorLeftAt: moment("tutor_left_at"),
    endedAt: moment("ended_at"),
  },
  (table) => [
    index("call_session_lesson_id_idx").on(table.lessonId),
    uniqueIndex("call_session_active_lesson_unique")
      .on(table.lessonId)
      .where(sql`${table.endedAt} IS NULL`),
    check("call_session_time_check", sql`${table.endedAt} >= ${table.startedAt}`),
  ],
);

export const callRemovalTable = pgTable(
  "call_removal",
  {
    callSessionId: uuid("call_session_id")
      .notNull()
      .references(() => callSessionTable.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    createdAt,
  },
  (table) => [
    primaryKey({ columns: [table.callSessionId, table.userId] }),
    index("call_removal_user_id_idx").on(table.userId),
  ],
);
