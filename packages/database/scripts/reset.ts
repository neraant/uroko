import { recreateDatabase } from "#src/admin";
import { runMigrations } from "#src/migrate";
import { assertLocalDatabase, getMigrationUrl } from "./env";

const url = getMigrationUrl();
assertLocalDatabase(url);
await recreateDatabase(url);
await runMigrations(url);
