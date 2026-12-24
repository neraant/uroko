import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, moment } from "#src/columns";

export const outboxTable = pgTable(
  "outbox",
  {
    id: uuid("id").primaryKey(),
    kind: text("kind").notNull(),
    data: jsonb("data").notNull(),
    uniqueKey: text("unique_key").unique(),
    runAt: moment("run_at").notNull().defaultNow(),
    lockedUntil: moment("locked_until"),
    attempts: integer("attempts").notNull().default(0),
    completedAt: moment("completed_at"),
    failedAt: moment("failed_at"),
    lastError: text("last_error"),
    createdAt,
  },
  (table) => [
    index("outbox_pending_run_at_idx")
      .on(table.runAt)
      .where(sql`${table.completedAt} IS NULL AND ${table.failedAt} IS NULL`),
    check("outbox_attempts_check", sql`${table.attempts} >= 0`),
    check("outbox_result_check", sql`num_nonnulls(${table.completedAt}, ${table.failedAt}) <= 1`),
  ],
);
