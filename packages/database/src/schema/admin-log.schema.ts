import { index, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt } from "#src/columns";

export const adminLogAccessEnum = pgEnum("admin_log_access", ["read", "change"]);

export const adminLogTable = pgTable(
  "admin_log",
  {
    id: uuid("id").primaryKey(),
    adminId: text("admin_id").notNull(),
    adminName: text("admin_name").notNull(),
    workspaceId: text("workspace_id").notNull(),
    workspaceName: text("workspace_name").notNull(),
    access: adminLogAccessEnum("access").notNull(),
    procedure: text("procedure").notNull(),
    targetId: text("target_id"),
    createdAt,
  },
  (table) => [
    index("admin_log_created_at_idx").on(table.createdAt, table.id),
    index("admin_log_admin_created_at_idx").on(table.adminId, table.createdAt),
    index("admin_log_workspace_created_at_idx").on(table.workspaceId, table.createdAt),
  ],
);
