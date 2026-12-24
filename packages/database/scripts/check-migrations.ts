import { spawnSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import journal from "../migrations/meta/_journal.json" with { type: "json" };

const COPY = "node_modules/.cache/migrations-check";

const misplaced = journal.entries.find((entry, index) => {
  const previous = journal.entries[index - 1];
  return previous && (entry.idx <= previous.idx || entry.when <= previous.when);
});

if (misplaced) {
  console.error(
    `Migration ${misplaced.tag} is out of order in migrations/meta/_journal.json, so a deployed database can skip it.
Delete your unmerged migration (its .sql, its snapshot and its journal entry) and run \`pnpm db:generate --name <name>\` again.`,
  );
  process.exit(1);
}

rmSync(COPY, { recursive: true, force: true });
cpSync("migrations", COPY, { recursive: true });

const { status, stdout, stderr } = spawnSync("drizzle-kit", ["generate"], {
  env: { ...process.env, MIGRATIONS_DIR: `./${COPY}` },
  encoding: "utf8",
});
rmSync(COPY, { recursive: true, force: true });

// drizzle-kit exits with 0 when it needs a prompt and has no terminal.
const isUpToDate = status === 0 && stdout.includes("No schema changes");

if (!isUpToDate) {
  const output = `${stdout}${stderr}`;
  const help = output.includes("Interactive prompts require a TTY")
    ? `The schema has a possible rename without a migration, and drizzle-kit asks about renames only in a terminal.
Either a human runs \`pnpm db:generate --name <name>\` in a terminal, or make two migrations:
add the new column or table first, drop the old one in a later migration.`
    : `If drizzle-kit reported an error above, fix it first.
Otherwise the schema has changes without a migration. Run \`pnpm db:generate --name <name>\`.`;
  console.error(`${output}\n${help}`);
  process.exit(1);
}
