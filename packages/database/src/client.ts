import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const CONNECTION_TIMEOUT_MS = 10_000;

// Next.js loads several copies of this module, and all of them must find the same property.
const AFTER_COMMIT = Symbol.for("uroko.afterCommit");

type AfterCommitType = Map<string, () => Promise<void>>;

export function createDatabase(url: string, onIdleError: (err: Error) => void = () => undefined) {
  const pool = new Pool({ connectionString: url, connectionTimeoutMillis: CONNECTION_TIMEOUT_MS });
  // Without a listener, a dropped idle connection crashes the process.
  pool.on("error", onIdleError);
  const db = drizzle({ client: pool });
  addAfterCommit(db);
  return { db, close: () => pool.end() };
}

export type DatabaseType = ReturnType<typeof createDatabase>["db"];
export type TransactionType = Parameters<Parameters<DatabaseType["transaction"]>[0]>[0];

export type DbClientType = DatabaseType | TransactionType;

export async function runAfterCommit(
  client: DbClientType,
  dedupeKey: string,
  work: () => Promise<void>,
): Promise<void> {
  const { [AFTER_COMMIT]: afterCommit } = client as { [AFTER_COMMIT]?: AfterCommitType };
  if (afterCommit) {
    afterCommit.set(dedupeKey, work);
  } else {
    await work();
  }
}

function addAfterCommit(db: DatabaseType): void {
  const transaction = db.transaction.bind(db);
  db.transaction = async (work, config) => {
    const afterCommit: AfterCommitType = new Map();
    const result = await transaction((tx) => work(attachAfterCommit(tx, afterCommit)), config);
    for (const run of afterCommit.values()) {
      await run();
    }
    return result;
  };
}

function attachAfterCommit(tx: TransactionType, afterCommit: AfterCommitType): TransactionType {
  const savepoint = tx.transaction.bind(tx);
  tx.transaction = (work) => savepoint((nested) => work(attachAfterCommit(nested, afterCommit)));
  return Object.assign(tx, { [AFTER_COMMIT]: afterCommit });
}
