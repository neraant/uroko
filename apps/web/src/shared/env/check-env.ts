import { parseEnv } from "@workspace/contract/shared/env.schema";

export function exitOnInvalidEnv(): void {
  try {
    parseEnv(process.env);
  } catch (error) {
    // `next start` logs an error thrown here and keeps listening.
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
