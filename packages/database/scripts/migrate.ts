import { runMigrations } from "#src/migrate";
import { describeDatabase, getMigrationUrl } from "./env";

const url = getMigrationUrl();
console.log(`Migrating ${describeDatabase(url)}`);
await runMigrations(url);
