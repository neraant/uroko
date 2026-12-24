import { index, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { userTable } from "#src/schema/auth.schema";

export const exampleTable = pgTable(
  "example",
  {
    id: uuid("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    // Milliseconds, like a JS Date: with microseconds the pagination cursor skips rows.
    createdAt: timestamp("created_at", { withTimezone: true, precision: 3 }).notNull(),
  },
  (table) => [
    unique("example_owner_title_unique").on(table.ownerId, table.title),
    index("example_owner_created_idx").on(table.ownerId, table.createdAt, table.id),
  ],
);
