import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buffer } from "node:stream/consumers";
import { gunzipSync } from "node:zlib";
import { type LiveEnvType, parseEnv } from "@workspace/contract/shared/env.schema";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createLogger } from "#src/shared/log/app.logger";
import { createAnalytics } from "#src/shared/service/analytics/analytics.factory";

const BASE = {
  DATABASE_URL: "unused",
  BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret",
  BETTER_AUTH_URL: "http://localhost:3000",
};

const LIVE: LiveEnvType = {
  ...BASE,
  EXTERNAL_SERVICES: "live",
  AUTH_RATE_LIMIT: true,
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

const requestSchema = z.object({
  batch: z.tuple([z.looseObject({ properties: z.record(z.string(), z.unknown()) })]),
});

function createEvent() {
  return { name: "sign_up_completed", distinctId: randomUUID(), method: "password" } as const;
}

describe("analytics", () => {
  let logs = "";
  const logger = createLogger("info", { write: (line) => void (logs += line) });

  beforeEach(() => {
    logs = "";
  });

  describe("with dev services", () => {
    let dataDir: string;

    beforeEach(async () => {
      dataDir = await mkdtemp(join(tmpdir(), "analytics-"));
    });

    afterEach(() => rm(dataDir, { recursive: true }));

    it("writes only the listed fields to the file", async () => {
      const event = createEvent();
      const analytics = createAnalytics(parseEnv({ ...BASE, DEV_DATA_DIR: dataDir }), logger);

      await analytics.track({ ...event, ...{ email: "ada@example.com" } });

      const line = await readFile(join(dataDir, "analytics.jsonl"), "utf8");
      expect(JSON.parse(line)).toMatchObject(event);
      expect(line).not.toContain("ada@example.com");
    });
  });

  describe("with PostHog", () => {
    let server: Server;
    let status: number;
    let requests: { url: string | undefined; authorization: string | undefined; body: string }[];

    beforeEach(async () => {
      status = 200;
      requests = [];
      server = createServer((request, response) => {
        void buffer(request).then((body) => {
          const { authorization } = request.headers;
          requests.push({ url: request.url, authorization, body: gunzipSync(body).toString() });
          response.writeHead(status, { "content-type": "application/json" }).end('{"results":{}}');
        });
      });
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    });

    afterEach(() => new Promise((resolve) => server.close(resolve)));

    function createLive() {
      const { port } = server.address() as AddressInfo;
      return createAnalytics({ ...LIVE, POSTHOG_HOST: `http://127.0.0.1:${port}` }, logger);
    }

    it("sends only the listed fields, without a person profile or location", async () => {
      const { name, distinctId, method } = createEvent();

      await createLive().track({ name, distinctId, method, ...{ email: "ada@example.com", note: "Weak at verbs" } });

      expect(requests).toHaveLength(1);
      expect(requests[0]).toMatchObject({ url: "/i/v1/analytics/events", authorization: "Bearer phc_test" });
      const [sent] = requestSchema.parse(JSON.parse(requests[0]?.body ?? "")).batch;
      expect(sent).toMatchObject({
        event: name,
        distinct_id: distinctId,
        options: { process_person_profile: false },
        properties: { method, $geoip_disable: true },
      });
      expect(Object.keys(sent.properties).sort()).toEqual([
        "$geoip_disable",
        "$is_server",
        "$lib",
        "$lib_version",
        "method",
      ]);
    });

    it("does not send or log an identifier that is not anonymous", async () => {
      await createLive().track({ ...createEvent(), distinctId: "ada@example.com" });

      expect(requests).toEqual([]);
      expect(logs).toContain("analytics event not recorded");
      expect(logs).not.toContain("ada@example.com");
    });

    it("logs a refused event and does not fail the caller", async () => {
      status = 401;

      await expect(createLive().track(createEvent())).resolves.toBeUndefined();

      expect(logs).toContain("analytics event not delivered");
      expect(logs).toContain("HTTP 401");
    });
  });
});
