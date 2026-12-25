import { spawnSync } from "node:child_process";
import { prepareTestDatabase } from "@workspace/database/testing";

const isCI = Boolean(process.env.CI);
const databaseUrl = await prepareTestDatabase("app_e2e");

const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  DATABASE_URL_UNPOOLED: databaseUrl,
  ...(isCI ? {} : { E2E_DEV_SERVER: "1" }),
};

function run(...args: string[]): void {
  const { status } = spawnSync("pnpm", args, { env, stdio: "inherit" });
  if (status !== 0) {
    process.exit(status ?? 1);
  }
}

run("--filter", "@workspace/database", "db:seed");
if (isCI) {
  run("exec", "next", "build");
  run("exec", "next", "start");
} else {
  run("exec", "next", "dev");
}
