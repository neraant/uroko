import { sql } from "drizzle-orm";
import { check, index, pgTable, text, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, currencyCode, isCurrencyCode, minorUnits, moment, updatedAt } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";

export const studentTable = pgTable(
  "student",
  {
    id: uuid("id").primaryKey(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => userTable.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    subject: text("subject"),
    level: text("level"),
    goal: text("goal"),
    payerName: text("payer_name"),
    payerEmail: text("payer_email"),
    payerPhone: text("payer_phone"),
    notes: text("notes"),
    lessonPrice: minorUnits("lesson_price"),
    currency: currencyCode(),
    archivedAt: moment("archived_at"),
    disconnectedAt: moment("disconnected_at"),
    createdAt,
    updatedAt,
  },
  (table) => [
    unique("student_tutor_user_unique").on(table.tutorId, table.userId),
    index("student_user_id_idx").on(table.userId),
    check("student_currency_check", isCurrencyCode(table.currency)),
    check("student_lesson_price_check", sql`${table.lessonPrice} >= 0`),
  ],
);

export const invitationTable = pgTable(
  "invitation",
  {
    id: uuid("id").primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => studentTable.id, { onDelete: "cascade" }),
    email: text("email"),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: moment("expires_at").notNull(),
    revokedAt: moment("revoked_at"),
    acceptedAt: moment("accepted_at"),
    createdAt,
  },
  (table) => [
    index("invitation_student_id_idx").on(table.studentId),
    uniqueIndex("invitation_open_student_unique")
      .on(table.studentId)
      .where(sql`${table.revokedAt} IS NULL AND ${table.acceptedAt} IS NULL`),
  ],
);
