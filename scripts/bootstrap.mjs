import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (!existsSync(".env.local")) {
  const secret = randomBytes(32).toString("hex");
  writeFileSync(".env.local", readFileSync(".env.example", "utf8").replace("replace-me", secret));
}

for (const command of ["pnpm install", "pnpm db:start", "pnpm db:migrate", "pnpm db:seed"]) {
  execSync(command, { stdio: "inherit" });
}
