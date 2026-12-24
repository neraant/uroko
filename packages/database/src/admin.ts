import { Client, escapeIdentifier } from "pg";

async function runOnServer(url: string, toStatements: (database: string) => string[]): Promise<void> {
  const server = new URL(url);
  const database = escapeIdentifier(server.pathname.slice(1));
  server.pathname = "/postgres";

  const client = new Client({ connectionString: server.toString() });
  await client.connect();
  try {
    for (const statement of toStatements(database)) {
      await client.query(statement);
    }
  } finally {
    await client.end();
  }
}

export const recreateDatabase = (url: string) =>
  runOnServer(url, (name) => [`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`, `CREATE DATABASE ${name}`]);

export const dropDatabase = (url: string) =>
  runOnServer(url, (name) => [`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`]);
