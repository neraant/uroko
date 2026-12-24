import { createHash } from "node:crypto";
import { AccessToken } from "livekit-server-sdk";
import { describe, expect, it } from "vitest";
import { createLiveKitVideo } from "#src/shared/service/video/video.livekit.adapter";

const KEYS = { apiKey: "devkey", apiSecret: "secret" };

describe("LiveKit webhook", () => {
  const video = createLiveKitVideo({ url: "ws://localhost:7880", ...KEYS });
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

  it("reads a signed event", async () => {
    expect(await video.readWebhook({ body, authorization: await sign(body) })).toEqual({
      type: "participantLeft",
      room: "lesson-1",
      identity: "ada",
    });
  });

  it("refuses a changed body, a foreign secret and a missing signature", async () => {
    await expect(video.readWebhook({ body, authorization: await sign("{}") })).rejects.toThrow();
    await expect(video.readWebhook({ body, authorization: await sign(body, "other-secret") })).rejects.toThrow();
    await expect(video.readWebhook({ body, authorization: "" })).rejects.toThrow();
  });
});
