import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, currencyCode, isCurrencyCode, minorUnits, moment, updatedAt } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";
import { groupTable } from "#src/schema/group.schema";
import { studentTable } from "#src/schema/student.schema";

export const lessonFormatEnum = pgEnum("lesson_format", ["uroko", "meet", "in_person"]);
export const lessonStatusEnum = pgEnum("lesson_status", ["scheduled", "completed", "cancelled"]);
export const rescheduleRequestStatusEnum = pgEnum("reschedule_request_status", [
  "pending",
  "accepted",
  "declined",
  "cancelled",
]);

export const lessonSeriesTable = pgTable(
  "lesson_series",
  {
    id: uuid("id").primaryKey(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    studentId: uuid("student_id").references(() => studentTable.id),
    groupId: uuid("group_id").references(() => groupTable.id),
    intervalWeeks: smallint("interval_weeks").notNull(),
    isoWeekdays: smallint("iso_weekdays").array().notNull(),
    timeZone: text("time_zone").notNull(),
    startDate: date("start_date").notNull(),
    startTime: time("start_time").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    endDate: date("end_date"),
    occurrenceCount: integer("occurrence_count"),
    generatedUntil: date("generated_until").notNull(),
    format: lessonFormatEnum("format").notNull(),
    meetUrl: text("meet_url"),
    price: minorUnits("price").notNull(),
    currency: currencyCode(),
    topic: text("topic"),
    createdAt,
    updatedAt,
  },
  (table) => [
    index("lesson_series_tutor_id_idx").on(table.tutorId),
    index("lesson_series_student_id_idx").on(table.studentId),
    index("lesson_series_group_id_idx").on(table.groupId),
    check("lesson_series_audience_check", sql`num_nonnulls(${table.studentId}, ${table.groupId}) = 1`),
    check("lesson_series_interval_check", sql`${table.intervalWeeks} IN (1, 2)`),
    check(
      "lesson_series_weekdays_check",
      sql`cardinality(${table.isoWeekdays}) > 0 AND ${table.isoWeekdays} <@ '{1,2,3,4,5,6,7}'::smallint[]`,
    ),
    check("lesson_series_duration_check", sql`${table.durationMinutes} > 0`),
    check("lesson_series_end_check", sql`num_nonnulls(${table.endDate}, ${table.occurrenceCount}) <= 1`),
    check("lesson_series_occurrence_count_check", sql`${table.occurrenceCount} > 0`),
    check("lesson_series_price_check", sql`${table.price} >= 0`),
    check("lesson_series_currency_check", isCurrencyCode(table.currency)),
  ],
);

export const lessonTable = pgTable(
  "lesson",
  {
    id: uuid("id").primaryKey(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    studentId: uuid("student_id").references(() => studentTable.id),
    groupId: uuid("group_id").references(() => groupTable.id),
    seriesId: uuid("series_id").references(() => lessonSeriesTable.id),
    seriesDate: date("series_date"),
    startsAt: moment("starts_at").notNull(),
    endsAt: moment("ends_at").notNull(),
    format: lessonFormatEnum("format").notNull(),
    meetUrl: text("meet_url"),
    status: lessonStatusEnum("status").notNull().default("scheduled"),
    cancelReason: text("cancel_reason"),
    topic: text("topic"),
    plan: text("plan"),
    summary: text("summary"),
    createdAt,
    updatedAt,
  },
  (table) => [
    unique("lesson_series_date_unique").on(table.seriesId, table.seriesDate),
    index("lesson_tutor_starts_at_idx").on(table.tutorId, table.startsAt),
    index("lesson_student_id_idx").on(table.studentId),
    index("lesson_group_id_idx").on(table.groupId),
    index("lesson_scheduled_starts_at_idx")
      .on(table.startsAt)
      .where(sql`${table.status} = 'scheduled'`),
    index("lesson_scheduled_ends_at_idx")
      .on(table.endsAt)
      .where(sql`${table.status} = 'scheduled'`),
    check("lesson_audience_check", sql`num_nonnulls(${table.studentId}, ${table.groupId}) = 1`),
    check("lesson_series_date_check", sql`num_nonnulls(${table.seriesId}, ${table.seriesDate}) IN (0, 2)`),
    check("lesson_time_check", sql`${table.endsAt} > ${table.startsAt}`),
  ],
);

export const lessonParticipantTable = pgTable(
  "lesson_participant",
  {
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessonTable.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => studentTable.id),
    price: minorUnits("price").notNull(),
    discount: minorUnits("discount").notNull().default(0),
    currency: currencyCode(),
    isPresent: boolean("is_present").notNull().default(true),
    isCharged: boolean("is_charged").notNull().default(true),
    createdAt,
  },
  (table) => [
    primaryKey({ columns: [table.lessonId, table.studentId] }),
    index("lesson_participant_student_id_idx").on(table.studentId),
    check("lesson_participant_price_check", sql`${table.price} >= 0`),
    check("lesson_participant_discount_check", sql`${table.discount} BETWEEN 0 AND ${table.price}`),
    check("lesson_participant_currency_check", isCurrencyCode(table.currency)),
  ],
);

export const rescheduleRequestTable = pgTable(
  "reschedule_request",
  {
    id: uuid("id").primaryKey(),
    lessonId: uuid("lesson_id").notNull(),
    studentId: uuid("student_id").notNull(),
    proposedStartsAt: moment("proposed_starts_at").notNull(),
    comment: text("comment"),
    status: rescheduleRequestStatusEnum("status").notNull().default("pending"),
    answeredAt: moment("answered_at"),
    createdAt,
  },
  (table) => [
    foreignKey({
      name: "reschedule_request_participant_fk",
      columns: [table.lessonId, table.studentId],
      foreignColumns: [lessonParticipantTable.lessonId, lessonParticipantTable.studentId],
    }).onDelete("cascade"),
    index("reschedule_request_participant_idx").on(table.lessonId, table.studentId),
    uniqueIndex("reschedule_request_pending_unique")
      .on(table.lessonId, table.studentId)
      .where(sql`${table.status} = 'pending'`),
  ],
);

export const busySlotTable = pgTable(
  "busy_slot",
  {
    id: uuid("id").primaryKey(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    startsAt: moment("starts_at").notNull(),
    endsAt: moment("ends_at").notNull(),
    title: text("title"),
    createdAt,
  },
  (table) => [
    index("busy_slot_tutor_starts_at_idx").on(table.tutorId, table.startsAt),
    check("busy_slot_time_check", sql`${table.endsAt} > ${table.startsAt}`),
  ],
);
