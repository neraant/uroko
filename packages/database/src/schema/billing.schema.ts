import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, currencyCode, isCurrencyCode, minorUnits, moment, updatedAt } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";
import { lessonParticipantTable } from "#src/schema/lesson.schema";
import { studentTable } from "#src/schema/student.schema";

export const chargeKindEnum = pgEnum("charge_kind", ["lesson", "manual", "package"]);
export const paymentMethodEnum = pgEnum("payment_method", ["cash", "card", "transfer", "other"]);

export const lessonPackageTable = pgTable(
  "lesson_package",
  {
    id: uuid("id").primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => studentTable.id, { onDelete: "cascade" }),
    lessonCount: integer("lesson_count").notNull(),
    price: minorUnits("price").notNull(),
    currency: currencyCode(),
    createdAt,
  },
  (table) => [
    index("lesson_package_student_created_at_idx").on(table.studentId, table.createdAt),
    check("lesson_package_lesson_count_check", sql`${table.lessonCount} > 0`),
    check("lesson_package_price_check", sql`${table.price} >= 0`),
    check("lesson_package_currency_check", isCurrencyCode(table.currency)),
  ],
);

export const chargeTable = pgTable(
  "charge",
  {
    id: uuid("id").primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => studentTable.id, { onDelete: "cascade" }),
    kind: chargeKindEnum("kind").notNull(),
    lessonId: uuid("lesson_id"),
    packageId: uuid("package_id").references(() => lessonPackageTable.id),
    amount: minorUnits("amount").notNull(),
    discount: minorUnits("discount").notNull().default(0),
    currency: currencyCode(),
    description: text("description"),
    chargedAt: moment("charged_at").notNull(),
    createdAt,
    updatedAt,
  },
  (table) => [
    foreignKey({
      name: "charge_participant_fk",
      columns: [table.lessonId, table.studentId],
      foreignColumns: [lessonParticipantTable.lessonId, lessonParticipantTable.studentId],
    }),
    unique("charge_lesson_student_unique").on(table.lessonId, table.studentId),
    uniqueIndex("charge_package_sale_unique")
      .on(table.packageId)
      .where(sql`${table.kind} = 'package'`),
    index("charge_student_charged_at_idx").on(table.studentId, table.chargedAt),
    index("charge_package_id_idx").on(table.packageId),
    check("charge_lesson_check", sql`(${table.kind} = 'lesson') = (${table.lessonId} IS NOT NULL)`),
    check(
      "charge_package_check",
      sql`CASE ${table.kind} WHEN 'package' THEN ${table.packageId} IS NOT NULL WHEN 'manual' THEN ${table.packageId} IS NULL ELSE ${table.packageId} IS NULL OR ${table.amount} = 0 END`,
    ),
    check("charge_amount_check", sql`${table.amount} >= 0`),
    check("charge_discount_check", sql`${table.discount} BETWEEN 0 AND ${table.amount}`),
    check("charge_currency_check", isCurrencyCode(table.currency)),
  ],
);

export const paymentTable = pgTable(
  "payment",
  {
    id: uuid("id").primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => studentTable.id, { onDelete: "cascade" }),
    amount: minorUnits("amount").notNull(),
    currency: currencyCode(),
    paidOn: date("paid_on").notNull(),
    method: paymentMethodEnum("method").notNull(),
    comment: text("comment"),
    deletedAt: moment("deleted_at"),
    createdAt,
    updatedAt,
  },
  (table) => [
    index("payment_student_paid_on_idx").on(table.studentId, table.paidOn),
    check("payment_amount_check", sql`${table.amount} > 0`),
    check("payment_currency_check", isCurrencyCode(table.currency)),
  ],
);

export const paymentRevisionTable = pgTable(
  "payment_revision",
  {
    id: uuid("id").primaryKey(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => paymentTable.id, { onDelete: "cascade" }),
    changedBy: text("changed_by").references(() => userTable.id, { onDelete: "set null" }),
    previousAmount: minorUnits("previous_amount").notNull(),
    previousPaidOn: date("previous_paid_on").notNull(),
    previousMethod: paymentMethodEnum("previous_method").notNull(),
    previousComment: text("previous_comment"),
    createdAt,
  },
  (table) => [index("payment_revision_payment_created_at_idx").on(table.paymentId, table.createdAt)],
);
