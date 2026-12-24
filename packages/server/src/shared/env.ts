import { type EnvType, parseEnv } from "@workspace/contract/shared/env.schema";

export function readEnv(): EnvType & { trustedOrigins: string[] } {
  const env = parseEnv(process.env);
  const vercelOrigins = [process.env.VERCEL_BRANCH_URL, process.env.VERCEL_URL]
    .filter(Boolean)
    .map((host) => `https://${host}`);

  return { ...env, trustedOrigins: [new URL(env.BETTER_AUTH_URL).origin, ...vercelOrigins] };
}
