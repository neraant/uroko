// Stop hook: Claude cannot finish a turn while lint or typecheck fails on uncommitted changes or on the current branch.
import { exec, execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const MAX_ATTEMPTS = 3;
const MAX_REPORT_LENGTH = 4000;

const input = JSON.parse(readFileSync(0, "utf8"));
const counterFile = join(tmpdir(), `claude-verify-on-stop-${input.session_id}`);
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();

function countBranchCommits(root) {
  try {
    return Number(git(root, "rev-list", "--count", "master..HEAD"));
  } catch {
    return 0; // No commits yet, or no local master.
  }
}

// Returns the repo root (or worktree root) if there is work to check. Works before the first commit.
function findChangedRoot() {
  try {
    const root = git(input.cwd ?? process.cwd(), "rev-parse", "--show-toplevel");
    return git(root, "status", "--porcelain") || countBranchCommits(root) > 0 ? root : null;
  } catch {
    return null;
  }
}

function run(command, cwd) {
  const options = { cwd, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" } };
  return new Promise((resolve) => {
    exec(command, options, (error, stdout, stderr) => {
      resolve(error ? `### ${command}\n${`${stdout}${stderr}`.slice(-MAX_REPORT_LENGTH)}` : "");
    });
  });
}

async function collectFailures() {
  const root = findChangedRoot();
  if (!root) return "";
  const format = await run("pnpm format", root);
  // Through turbo, so nothing runs again when nothing has changed.
  const checks = await run("pnpm check:fast", root);
  return [format, checks].filter(Boolean).join("\n\n");
}

function readAttempts() {
  try {
    return Number(readFileSync(counterFile, "utf8")) || 0;
  } catch {
    return 0;
  }
}

function decide(report) {
  const attempt = input.stop_hook_active ? readAttempts() + 1 : 1;
  if (!report || attempt > MAX_ATTEMPTS) {
    rmSync(counterFile, { force: true });
    return report ? { systemMessage: `verify-on-stop: checks still fail after ${MAX_ATTEMPTS} attempts.` } : {};
  }
  writeFileSync(counterFile, String(attempt));
  return {
    decision: "block",
    reason: `Checks failed. Fix the root cause. Do not disable rules or edit lint or TypeScript config.\n\n${report}`,
  };
}

process.stdout.write(JSON.stringify(decide(await collectFailures())));
