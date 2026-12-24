import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const CONNECTION_TIMEOUT_MS = 10_000;

export function createDatabase(url: string, onIdleError: (err: Error) => void = () => undefined) {
  const pool = new Pool({ connectionString: url, connectionTimeoutMillis: CONNECTION_TIMEOUT_MS });
  // Without a listener, a dropped idle connection crashes the process.
  pool.on("error", onIdleError);
  return { db: drizzle({ client: pool }), close: () => pool.end() };
}

export type DatabaseType = ReturnType<typeof createDatabase>["db"];
export type TransactionType = Parameters<Parameters<DatabaseType["transaction"]>[0]>[0];

export type DbClientType = DatabaseType | TransactionType;
