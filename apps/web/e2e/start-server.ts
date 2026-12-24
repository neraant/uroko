import { spawnSync } from "node:child_process";
import { prepareTestDatabase } from "@workspace/database/testing";

const isCI = Boolean(process.env.CI);
const databaseUrl = await prepareTestDatabase("app_e2e");

const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  ...(isCI ? {} : { E2E_DEV_SERVER: "1" }),
};

function runNext(command: string): void {
  const { status } = spawnSync("pnpm", ["exec", "next", command], { env, stdio: "inherit" });
  if (status !== 0) {
    process.exit(status ?? 1);
  }
}

if (isCI) {
  runNext("build");
  runNext("start");
} else {
  runNext("dev");
}
