import { parseEnv } from "@workspace/contract/shared/env.schema";
import { describe, expect, it } from "vitest";

const BASE = {
  DATABASE_URL: "postgres://localhost/app",
  BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret",
  BETTER_AUTH_URL: "https://uroko.example.com",
};

const LIVE = {
  ...BASE,
  NODE_ENV: "production",
  SUPPORT_EMAIL: "help@example.com",
  BREVO_API_KEY: "key",
  EMAIL_FROM: "no-reply@example.com",
  R2_ACCOUNT_ID: "account",
  R2_ACCESS_KEY_ID: "id",
  R2_SECRET_ACCESS_KEY: "secret",
  R2_BUCKET: "bucket",
  REDIS_URL: "rediss://default:password@redis.example.com:6379",
  LIVEKIT_URL: "wss://uroko.livekit.cloud",
  LIVEKIT_API_KEY: "key",
  LIVEKIT_API_SECRET: "secret",
  GOOGLE_CLIENT_ID: "id",
  GOOGLE_CLIENT_SECRET: "secret",
  INNGEST_EVENT_KEY: "key",
  INNGEST_SIGNING_KEY: "key",
  POSTHOG_KEY: "phc_key",
  POSTHOG_HOST: "https://eu.i.posthog.com",
};

function readProblems(source: Record<string, string | undefined>): string[] {
  try {
    parseEnv(source);
  } catch (error) {
    return String(error)
      .split("\n")
      .filter((line) => line.startsWith("- "));
  }
  return [];
}

describe("parseEnv", () => {
  it("uses live services in production and dev services elsewhere", () => {
    expect(parseEnv(LIVE).EXTERNAL_SERVICES).toBe("live");
    expect(parseEnv({ ...BASE, NODE_ENV: "development" }).EXTERNAL_SERVICES).toBe("dev");
  });

  it("names every variable that live services miss", () => {
    const services = Object.keys(LIVE).filter((name) => !(name in BASE) && name !== "NODE_ENV");

    expect(readProblems({ ...BASE, NODE_ENV: "production" })).toEqual(services.map((name) => `- ${name}: is not set`));
  });

  it("treats an empty value as not set", () => {
    expect(parseEnv({ ...BASE, AUTH_RATE_LIMIT: "", EXTERNAL_SERVICES: "" }).AUTH_RATE_LIMIT).toBe(true);
    expect(readProblems({ ...LIVE, BETTER_AUTH_URL: " " })).toEqual(["- BETTER_AUTH_URL: is not set"]);
  });

  it("refuses dev services on Vercel", () => {
    expect(() => parseEnv({ ...BASE, VERCEL: "1", EXTERNAL_SERVICES: "dev" })).toThrow("not allowed on Vercel");
  });

  it("allows dev services in production only on localhost", () => {
    const env = { ...BASE, NODE_ENV: "production", EXTERNAL_SERVICES: "dev" };

    expect(parseEnv({ ...env, BETTER_AUTH_URL: "http://localhost:3107" }).EXTERNAL_SERVICES).toBe("dev");
    expect(() => parseEnv(env)).toThrow("only if BETTER_AUTH_URL is on localhost");
  });

  it("refuses an unencrypted public address with live services", () => {
    expect(
      readProblems({ ...LIVE, BETTER_AUTH_URL: "http://uroko.example.com", LIVEKIT_URL: "ws://live.example.com" }),
    ).toEqual(["- BETTER_AUTH_URL: must start with https://", "- LIVEKIT_URL: must start with wss://"]);
    expect(readProblems({ ...LIVE, BETTER_AUTH_URL: "http://localhost:3000" })).toEqual([]);
  });

  it("accepts only the EU as the R2 jurisdiction, and none by default", () => {
    expect(parseEnv(LIVE)).not.toHaveProperty("R2_JURISDICTION");
    expect(parseEnv({ ...LIVE, R2_JURISDICTION: "" })).not.toHaveProperty("R2_JURISDICTION");
    expect(parseEnv({ ...LIVE, R2_JURISDICTION: "eu" })).toHaveProperty("R2_JURISDICTION", "eu");
    expect(readProblems({ ...LIVE, R2_JURISDICTION: "europe" })).toHaveLength(1);
  });

  it("refuses to turn off the rate limit with live services", () => {
    expect(readProblems({ ...LIVE, AUTH_RATE_LIMIT: "off" })).toEqual([
      "- AUTH_RATE_LIMIT: cannot be turned off with live services",
    ]);
  });

  it("refuses a personal PostHog key, which would silently turn analytics off", () => {
    const problems = readProblems({ ...LIVE, POSTHOG_KEY: "phx_hunter2" });

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("POSTHOG_KEY");
    expect(problems[0]).not.toContain("hunter2");
  });

  it("does not print a rejected value", () => {
    const problems = readProblems({ ...LIVE, REDIS_URL: "https://:hunter2@redis.example.com" });

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("REDIS_URL");
    expect(problems[0]).not.toContain("hunter2");
  });
});
