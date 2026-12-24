import { defineConfig } from "drizzle-kit";
import { findMigrationUrl } from "./scripts/env";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/*.ts",
  out: process.env.MIGRATIONS_DIR ?? "./migrations",
  dbCredentials: { url: findMigrationUrl() ?? "" },
});
