import { createHash } from "node:crypto";
import { AccessToken } from "livekit-server-sdk";
import { describe, expect, it } from "vitest";
import { createLogger } from "#src/shared/log/app.logger";
import { createLiveKitVideo } from "#src/shared/service/video/video.livekit.adapter";
import { type VideoEventType, VideoUnavailableError } from "#src/shared/service/video/video.port";

const KEYS = { apiKey: "devkey", apiSecret: "secret" };

const createVideo = (url = "ws://localhost:7880") =>
  createLiveKitVideo({ url, ...KEYS, logger: createLogger("silent") });

describe("LiveKit webhook", () => {
  const body = JSON.stringify({
    event: "participant_left",
    room: { name: "lesson-1" },
    participant: { identity: "ada" },
  });

  async function sign(content: string, apiSecret = KEYS.apiSecret): Promise<string> {
    const token = new AccessToken(KEYS.apiKey, apiSecret);
    token.sha256 = createHash("sha256").update(content).digest("base64");
    return token.toJwt();
  }

  const createRequest = (content: string, authorization?: string) =>
    new Request("http://localhost:3000/api/livekit", {
      method: "POST",
      headers: { "content-type": "application/webhook+json", ...(authorization && { authorization }) },
      body: content,
    });

  it("passes a signed event to the handler", async () => {
    const video = createVideo();
    const events: VideoEventType[] = [];
    video.startEvents((event) => Promise.resolve(void events.push(event)));

    const response = await video.handleWebhook(createRequest(body, await sign(body)));

    expect(response.status).toBe(200);
    expect(events).toEqual([{ type: "participantLeft", room: "lesson-1", identity: "ada" }]);
  });

  it("refuses a changed body, a foreign secret and a missing signature", async () => {
    const video = createVideo();
    const events: VideoEventType[] = [];
    video.startEvents((event) => Promise.resolve(void events.push(event)));

    for (const authorization of [await sign("{}"), await sign(body, "other-secret"), undefined]) {
      expect((await video.handleWebhook(createRequest(body, authorization))).status).toBe(401);
    }
    expect(events).toEqual([]);
  });

  it("answers with an error when the handler fails, so LiveKit sends the event again", async () => {
    const video = createVideo();
    video.startEvents(() => Promise.reject(new Error("boom")));

    expect((await video.handleWebhook(createRequest(body, await sign(body)))).status).toBe(500);
  });
});

it("reports an unreachable LiveKit and a refusal as an unavailable service", async () => {
  const room = { name: "lesson-1", maxParticipants: 11, emptyTimeoutSeconds: 60 };
  const refused = createLiveKitVideo({
    url: "ws://localhost:7880",
    apiKey: "devkey",
    apiSecret: "other-secret",
    logger: createLogger("silent"),
  });

  await expect(createVideo("ws://127.0.0.1:1").ensureRoom(room)).rejects.toThrow(VideoUnavailableError);
  await expect(refused.ensureRoom(room)).rejects.toThrow(VideoUnavailableError);
});

it("does not sign a token that outlives a removal from the call", () => {
  const participant = { room: "lesson-1", identity: "ada", name: "Ada" };

  expect(() => createVideo().signToken({ ...participant, expiresInSeconds: 601 })).toThrow(RangeError);
});
