import { randomUUID } from "node:crypto";
import { dropDatabase, recreateDatabase } from "#src/admin";
import { createDatabase } from "#src/client";
import { runMigrations } from "#src/migrate";

const DEFAULT_SERVER_URL = "postgres://postgres:postgres@localhost:54329/postgres";

export function getTestDatabaseUrl(name: string): string {
  const url = new URL(process.env.TEST_DATABASE_URL ?? DEFAULT_SERVER_URL);
  url.pathname = `/${name}`;
  return url.toString();
}

export async function prepareTestDatabase(name: string): Promise<string> {
  const url = getTestDatabaseUrl(name);
  await recreateDatabase(url);
  await runMigrations(url);
  return url;
}

export async function createTestDatabase() {
  const url = await prepareTestDatabase(`test_${randomUUID().replaceAll("-", "")}`);
  const { db, close } = createDatabase(url);

  return {
    db,
    drop: async () => {
      await close();
      await dropDatabase(url);
    },
  };
}
