import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevVideo } from "#src/shared/service/video/video.dev.adapter";
import type { VideoEventType } from "#src/shared/service/video/video.port";

const WAIT = { timeout: 8_000, interval: 100 };

describe("dev video", { timeout: 20_000 }, () => {
  const video = createDevVideo(createLogger("silent"));
  let room: string;
  let sockets: WebSocket[];

  beforeEach(async () => {
    room = randomUUID();
    sockets = [];
    await video.ensureRoom({ name: room, maxParticipants: 2, emptyTimeoutSeconds: 60 });
  });

  afterEach(async () => {
    sockets.forEach((socket) => socket.close());
    await video.closeRoom(room);
  });

  const signToken = (identity: string) => video.signToken({ room, identity, name: identity, expiresInSeconds: 600 });

  function joinWithoutMedia(token: string): Promise<boolean> {
    const socket = new WebSocket(`${video.serverUrl}/rtc?access_token=${token}&protocol=15`);
    sockets.push(socket);
    return new Promise((resolve) => {
      socket.addEventListener("message", () => resolve(true));
      socket.addEventListener("error", () => resolve(false));
      socket.addEventListener("close", () => resolve(false));
    });
  }

  it("keeps a removed participant out until they get a new token", async () => {
    const token = await signToken("ada");
    expect(await joinWithoutMedia(token)).toBe(true);

    await video.removeParticipant({ room, identity: "ada" });
    expect(await joinWithoutMedia(token)).toBe(false);

    await vi.waitFor(async () => expect(await joinWithoutMedia(await signToken("ada"))).toBe(true), WAIT);
  });

  it("does not reopen a closed room for an old token", async () => {
    const token = await signToken("ada");

    await video.closeRoom(room);

    expect(await joinWithoutMedia(token)).toBe(false);
  });

  it("reports who joined, who left and a closed room, and repeats an event that failed", async () => {
    const events: VideoEventType[] = [];
    let failures = 1;
    const { stop } = video.startEvents((event) => {
      if (event.room !== room) {
        return Promise.resolve();
      }
      if (failures-- > 0) {
        return Promise.reject(new Error("boom"));
      }
      events.push(event);
      return Promise.resolve();
    });

    await joinWithoutMedia(await signToken("ada"));
    await vi.waitFor(() => expect(events).toEqual([{ type: "participantJoined", room, identity: "ada" }]), WAIT);

    await video.removeParticipant({ room, identity: "ada" });
    await vi.waitFor(() => expect(events.at(-1)).toEqual({ type: "participantLeft", room, identity: "ada" }), WAIT);

    await video.closeRoom(room);
    await vi.waitFor(() => expect(events.at(-1)).toEqual({ type: "roomFinished", room }), WAIT);
    expect(events).toHaveLength(3);
    stop();
  });
});
