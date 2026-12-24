import { sql } from "drizzle-orm";
import { bigint, check, index, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt } from "#src/columns";
import { userTable } from "#src/schema/auth.schema";

export const fileStatusEnum = pgEnum("file_status", ["uploading", "ready"]);

export const fileTable = pgTable(
  "file",
  {
    id: uuid("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    uploadedBy: text("uploaded_by").references(() => userTable.id, { onDelete: "set null" }),
    storageKey: text("storage_key").notNull().unique(),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    size: bigint("size", { mode: "number" }).notNull(),
    status: fileStatusEnum("status").notNull().default("uploading"),
    createdAt,
  },
  (table) => [
    index("file_owner_id_idx").on(table.ownerId),
    index("file_uploaded_by_idx").on(table.uploadedBy),
    index("file_uploading_created_at_idx")
      .on(table.createdAt)
      .where(sql`${table.status} = 'uploading'`),
    index("file_name_trgm_idx").using("gin", table.name.op("gin_trgm_ops")),
    check("file_size_check", sql`${table.size} >= 0`),
  ],
);
