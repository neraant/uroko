import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  AUTH_RATE_LIMIT: z.stringbool().default(true),
  NODE_ENV: z.string().optional(),
});

export function readEnv() {
  const vercelUrls = [process.env.VERCEL_BRANCH_URL, process.env.VERCEL_URL]
    .filter(Boolean)
    .map((host) => `https://${host}`);

  const parsed = envSchema.safeParse({ ...process.env, BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || vercelUrls[0] });
  if (!parsed.success) {
    throw new Error(`Invalid environment. Run \`pnpm bootstrap\`.\n${z.prettifyError(parsed.error)}`);
  }
  return { ...parsed.data, trustedOrigins: [new URL(parsed.data.BETTER_AUTH_URL).origin, ...vercelUrls] };
}
