import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];
const envFile = fileURLToPath(new URL("../../../.env.local", import.meta.url));

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

export function findMigrationUrl(): string | undefined {
  return process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
}

export function getMigrationUrl(): string {
  const url = findMigrationUrl();
  if (!url) {
    throw new Error("DATABASE_URL is not set. Run `pnpm bootstrap`.");
  }
  return url;
}

export function describeDatabase(url: string): string {
  const { host, database } = new Client({ connectionString: url });
  return `${database} on ${host}`;
}

export function assertLocalDatabase(url: string): void {
  // Ask pg, not the URL: `localhost/app?host=prod` connects to prod.
  const { host } = new Client({ connectionString: url });
  if (!LOCAL_HOSTS.includes(host)) {
    throw new Error(`Refusing to change a non-local database: ${host}`);
  }
}
