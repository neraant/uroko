import { sql } from "drizzle-orm";
import { check, index, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, currencyCode, isCurrencyCode, minorUnits, updatedAt } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";
import { studentTable } from "#src/schema/student.schema";

export const groupTable = pgTable(
  "group",
  {
    id: uuid("id").primaryKey(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    subject: text("subject"),
    lessonPrice: minorUnits("lesson_price").notNull(),
    currency: currencyCode(),
    createdAt,
    updatedAt,
  },
  (table) => [
    index("group_tutor_id_idx").on(table.tutorId),
    check("group_currency_check", isCurrencyCode(table.currency)),
    check("group_lesson_price_check", sql`${table.lessonPrice} >= 0`),
  ],
);

export const groupMemberTable = pgTable(
  "group_member",
  {
    groupId: uuid("group_id")
      .notNull()
      .references(() => groupTable.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => studentTable.id, { onDelete: "cascade" }),
    lessonPrice: minorUnits("lesson_price"),
    createdAt,
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.studentId] }),
    index("group_member_student_id_idx").on(table.studentId),
    check("group_member_lesson_price_check", sql`${table.lessonPrice} >= 0`),
  ],
);
