import { parseEnv } from "@workspace/contract/shared/env.schema";
import { describe, expect, it } from "vitest";
import { createStorage } from "#src/shared/service/storage/storage.factory";

const LIVE = {
  EXTERNAL_SERVICES: "live",
  DATABASE_URL: "unused",
  BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret",
  BETTER_AUTH_URL: "http://localhost:3000",
  SUPPORT_EMAIL: "help@example.com",
  BREVO_API_KEY: "key",
  EMAIL_FROM: "no-reply@example.com",
  R2_ACCOUNT_ID: "account",
  R2_ACCESS_KEY_ID: "id",
  R2_SECRET_ACCESS_KEY: "secret",
  R2_BUCKET: "bucket",
  REDIS_URL: "redis://localhost:6379",
  LIVEKIT_URL: "ws://localhost:7880",
  LIVEKIT_API_KEY: "key",
  LIVEKIT_API_SECRET: "secret",
  GOOGLE_CLIENT_ID: "id",
  GOOGLE_CLIENT_SECRET: "secret",
  INNGEST_EVENT_KEY: "key",
  INNGEST_SIGNING_KEY: "key",
  POSTHOG_KEY: "phc_test",
  POSTHOG_HOST: "https://eu.i.posthog.com",
};

describe("live storage", () => {
  it.each([
    { jurisdiction: undefined, origin: "https://account.r2.cloudflarestorage.com" },
    { jurisdiction: "eu", origin: "https://account.eu.r2.cloudflarestorage.com" },
  ])("signs uploads and downloads for $origin", async ({ jurisdiction, origin }) => {
    const storage = createStorage(parseEnv({ ...LIVE, R2_JURISDICTION: jurisdiction }));

    const upload = await storage.createUploadRequest({
      key: "file/1",
      contentType: "application/pdf",
      size: 5,
      expiresInSeconds: 60,
    });
    const download = await storage.createDownloadUrl({
      key: "file/1",
      fileName: "a.pdf",
      disposition: "inline",
      expiresInSeconds: 60,
    });

    expect(new URL(upload.url).origin).toBe(origin);
    expect(new URL(download).origin).toBe(origin);
  });
});
