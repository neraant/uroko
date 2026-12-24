import { z } from "zod";

const baseEnvSchema = z.object({
  DATABASE_URL: z.string(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
  NODE_ENV: z.string().optional(),
});

const devEnvSchema = baseEnvSchema.extend({
  EXTERNAL_SERVICES: z.literal("dev"),
  AUTH_RATE_LIMIT: z.stringbool().default(true),
  DEV_DATA_DIR: z.string().default(".data"),
  SUPPORT_EMAIL: z.email().default("support@example.com"),
});

const liveEnvSchema = baseEnvSchema.extend({
  EXTERNAL_SERVICES: z.literal("live"),
  AUTH_RATE_LIMIT: z
    .stringbool()
    .default(true)
    .refine((isOn) => isOn, "cannot be turned off with live services"),
  SUPPORT_EMAIL: z.email(),
  BREVO_API_KEY: z.string(),
  EMAIL_FROM: z.email(),
  R2_ACCOUNT_ID: z.string(),
  R2_ACCESS_KEY_ID: z.string(),
  R2_SECRET_ACCESS_KEY: z.string(),
  R2_BUCKET: z.string(),
  REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  LIVEKIT_URL: z.url({ protocol: /^wss?$/ }),
  LIVEKIT_API_KEY: z.string(),
  LIVEKIT_API_SECRET: z.string(),
  GOOGLE_CLIENT_ID: z.string(),
  GOOGLE_CLIENT_SECRET: z.string(),
  INNGEST_EVENT_KEY: z.string(),
  INNGEST_SIGNING_KEY: z.string(),
  POSTHOG_KEY: z.string(),
  POSTHOG_HOST: z.url({ protocol: /^https$/ }),
});

const envSchema = z.discriminatedUnion("EXTERNAL_SERVICES", [devEnvSchema, liveEnvSchema], {
  error: "must be `dev` or `live`",
});

export type DevEnvType = z.infer<typeof devEnvSchema>;
export type LiveEnvType = z.infer<typeof liveEnvSchema>;
export type EnvType = DevEnvType | LiveEnvType;

export function parseEnv(source: Record<string, string | undefined>): EnvType {
  const filled = Object.fromEntries(Object.entries(source).filter(([, value]) => value?.trim()));
  const mode = filled.EXTERNAL_SERVICES ?? (filled.NODE_ENV === "production" ? "live" : "dev");

  if (mode === "dev" && filled.VERCEL) {
    throw new Error("EXTERNAL_SERVICES=dev is not allowed on Vercel. Remove it and set the keys of the live services.");
  }

  const parsed = envSchema.safeParse({ ...filled, EXTERNAL_SERVICES: mode });
  if (parsed.success) {
    return parsed.data;
  }

  const problems = parsed.error.issues.map(({ path, message }) => {
    const name = path.join(".");
    return `- ${name}: ${name === "EXTERNAL_SERVICES" || filled[name] ? message : "is not set"}`;
  });
  throw new Error(
    [`Invalid environment for EXTERNAL_SERVICES=${mode}:`, ...problems, "See .env.example for every variable."].join(
      "\n",
    ),
  );
}
