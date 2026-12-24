import { sql } from "drizzle-orm";
import { check, integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, currencyCode, isCurrencyCode, minorUnits, updatedAt } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";

export const localeEnum = pgEnum("locale", ["en", "ru"]);

export const profileTable = pgTable("profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => userTable.id, { onDelete: "cascade" }),
  locale: localeEnum("locale").notNull(),
  timeZone: text("time_zone"),
  analyticsId: text("analytics_id"),
  createdAt,
  updatedAt,
});

export const tutorSettingsTable = pgTable(
  "tutor_settings",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => userTable.id, { onDelete: "cascade" }),
    currency: currencyCode(),
    lessonDurationMinutes: integer("lesson_duration_minutes").notNull().default(60),
    lessonPrice: minorUnits("lesson_price"),
    createdAt,
    updatedAt,
  },
  (table) => [
    check("tutor_settings_currency_check", isCurrencyCode(table.currency)),
    check("tutor_settings_lesson_duration_check", sql`${table.lessonDurationMinutes} > 0`),
    check("tutor_settings_lesson_price_check", sql`${table.lessonPrice} >= 0`),
  ],
);
