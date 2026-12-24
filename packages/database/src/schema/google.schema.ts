import { index, pgEnum, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { createdAt, moment, updatedAt } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";
import { lessonTable } from "#src/schema/lesson.schema";

export const googleConnectionStatusEnum = pgEnum("google_connection_status", ["active", "reconnect_needed"]);
export const googleMeetStatusEnum = pgEnum("google_meet_status", ["creating", "ready", "failed"]);

export const googleConnectionTable = pgTable("google_connection", {
  userId: text("user_id")
    .primaryKey()
    .references(() => userTable.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  encryptedAccessToken: text("encrypted_access_token").notNull(),
  encryptedRefreshToken: text("encrypted_refresh_token").notNull(),
  accessTokenExpiresAt: moment("access_token_expires_at").notNull(),
  calendarId: text("calendar_id"),
  status: googleConnectionStatusEnum("status").notNull().default("active"),
  createdAt,
  updatedAt,
});

export const googleEventTable = pgTable(
  "google_event",
  {
    id: uuid("id").primaryKey(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .unique()
      .references(() => lessonTable.id, { onDelete: "set null" }),
    calendarId: text("calendar_id").notNull(),
    eventId: text("event_id").notNull(),
    meetStatus: googleMeetStatusEnum("meet_status"),
    syncedAt: moment("synced_at"),
    createdAt,
  },
  (table) => [
    index("google_event_tutor_id_idx").on(table.tutorId),
    unique("google_event_calendar_event_unique").on(table.calendarId, table.eventId),
  ],
);
