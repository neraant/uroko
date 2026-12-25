import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { type RealtimeMessageType, realtimeMessageSchema } from "@workspace/contract/shared/realtime.schema";
import { beforeEach, describe, expect, it } from "vitest";
import { createLogger } from "#src/shared/log/app.logger";
import { type CallType, createOpenScope } from "#src/shared/orpc/scope";
import { announceAccessChange } from "#src/shared/realtime/channel.access";
import { createRealtimeHandler } from "#src/shared/realtime/realtime.handler";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

const tutor: ActorType = { userId: "tutor", name: "Tutor", email: "tutor@example.com", role: UserRole.Tutor };
const admin: ActorType = { userId: "admin", name: "Admin", email: "admin@example.com", role: UserRole.Admin };
const logger = createLogger("silent");

describe("realtime connection", () => {
  let actor: ActorType | null;
  let openChats: Set<string>;
  let adminCalls: CallType[];
  let beforeAnswer: () => Promise<void>;
  let beforeSubscribe: () => Promise<void>;
  let interrupt: () => void;
  let active: Set<string>;
  let realtime: RealtimePortType;
  let handle: (request: Request) => Promise<Response>;

  beforeEach(() => {
    actor = tutor;
    openChats = new Set(["mine"]);
    adminCalls = [];
    beforeAnswer = () => Promise.resolve();
    beforeSubscribe = () => Promise.resolve();
    active = new Set();
    const dev = createDevRealtime(logger);
    realtime = {
      publish: dev.publish,
      subscribe: async (request) => {
        interrupt = request.onInterrupted;
        await beforeSubscribe();
        const { unsubscribe } = await dev.subscribe(request);
        active.add(request.channel);
        return {
          unsubscribe: () => {
            active.delete(request.channel);
            return unsubscribe();
          },
        };
      },
    };
    handle = createRealtimeHandler({
      realtime,
      logger,
      openScope: createOpenScope({
        getActor: () => Promise.resolve(actor),
        findWorkspace: (userId) => Promise.resolve(userId === tutor.userId ? tutor : null),
        logAdminCall: (_, call) => Promise.resolve(void adminCalls.push(call)),
      }),
      modules: [
        {
          channels: {
            chat: async (_, id) => {
              const isOpen = openChats.has(id);
              await beforeAnswer();
              return isOpen;
            },
          },
        },
      ],
    });
  });

  const connect = (query: string, signal?: AbortSignal) =>
    handle(new Request(`http://localhost:3000/api/realtime?${query}`, { signal }));

  async function listen(query: string, signal?: AbortSignal) {
    const response = await connect(query, signal);
    expect(response.status).toBe(200);
    const body = response.body ?? new ReadableStream<Uint8Array<ArrayBuffer>>();
    const reader = body.pipeThrough(new TextDecoderStream()).getReader();
    const next = async (): Promise<RealtimeMessageType | "end"> => {
      const { done, value } = await reader.read();
      return done ? "end" : realtimeMessageSchema.parse(JSON.parse(value.replace("data: ", "")));
    };
    return { next, cancel: () => reader.cancel() };
  }

  const message = (text: string) => ({ type: "message", data: { text } });

  it("delivers events of the allowed channels and nothing from a foreign or unknown one", async () => {
    const { next } = await listen(
      "channel=user:tutor&channel=user:other&channel=chat:mine&channel=chat:foreign&channel=board:any",
    );
    expect(await next()).toEqual({ kind: "ready" });

    for (const channel of ["user:other", "chat:foreign", "board:any", "chat:mine", "user:tutor"]) {
      await realtime.publish(channel, message(channel));
    }

    expect(await next()).toEqual({ kind: "event", channel: "chat:mine", event: message("chat:mine") });
    expect(await next()).toEqual({ kind: "event", channel: "user:tutor", event: message("user:tutor") });
    expect([...active].sort()).toEqual(["access:tutor", "chat:mine", "user:tutor"]);
  });

  it("ends a channel when access to it is revoked, and holds back events that arrive during the check", async () => {
    const { next } = await listen("channel=user:tutor&channel=chat:mine");
    await next();

    openChats.clear();
    await announceAccessChange(realtime, tutor.userId);
    await realtime.publish("chat:mine", message("secret"));
    await realtime.publish("user:tutor", message("still open"));

    expect(await next()).toEqual({ kind: "accessChanged", channels: ["chat:mine"] });
    expect(await next()).toEqual({ kind: "event", channel: "user:tutor", event: message("still open") });
    expect(active.has("chat:mine")).toBe(false);
  });

  it("notices a revocation that happens while the connection is being opened", async () => {
    beforeAnswer = async () => {
      beforeAnswer = () => Promise.resolve();
      openChats.clear();
      await announceAccessChange(realtime, tutor.userId);
    };

    const { next } = await listen("channel=chat:mine");

    expect(await next()).toEqual({ kind: "ready" });
    expect(await next()).toEqual({ kind: "accessChanged", channels: ["chat:mine"] });
  });

  it("opens a channel again when access returns", async () => {
    openChats.clear();
    const { next } = await listen("channel=chat:mine");
    await next();

    openChats.add("mine");
    await announceAccessChange(realtime, tutor.userId);
    expect(await next()).toEqual({ kind: "accessChanged", channels: ["chat:mine"] });

    await realtime.publish("chat:mine", message("hello"));
    expect(await next()).toEqual({ kind: "event", channel: "chat:mine", event: message("hello") });
  });

  it("notices a session that ends before the connection listens to access changes", async () => {
    beforeSubscribe = () => {
      actor = null;
      return Promise.resolve();
    };

    const { next } = await listen("channel=user:tutor");

    expect(await next()).toBe("end");
    expect(active.size).toBe(0);
  });

  it("limits the open connections of one user and frees the place of a closed one", async () => {
    const tabs = await Promise.all(Array.from({ length: 20 }, () => listen("channel=user:tutor")));
    expect((await connect("channel=user:tutor")).status).toBe(429);

    await tabs[0]?.cancel();
    expect((await connect("channel=user:tutor")).status).toBe(200);
  });

  it("closes the connection when the session has ended", async () => {
    const { next } = await listen("channel=user:tutor");
    await next();

    actor = null;
    await announceAccessChange(realtime, tutor.userId);

    expect(await next()).toBe("end");
    expect(active.size).toBe(0);
    expect((await connect("channel=user:tutor")).status).toBe(401);
  });

  it("closes the connection when events may have been lost, and lets go of a closed tab", async () => {
    const interrupted = await listen("channel=user:tutor");
    await interrupted.next();
    interrupt();
    expect(await interrupted.next()).toBe("end");
    expect(active.size).toBe(0);

    const cancelled = await listen("channel=user:tutor");
    await cancelled.next();
    await cancelled.cancel();
    expect(active.size).toBe(0);

    const tab = new AbortController();
    const aborted = await listen("channel=user:tutor", tab.signal);
    await aborted.next();
    tab.abort();
    expect(await aborted.next()).toBe("end");
    expect(active.size).toBe(0);
  });

  it("opens a workspace only for an admin, logs it and follows access of both users", async () => {
    expect((await connect("channel=user:tutor&workspace=tutor")).status).toBe(403);
    actor = admin;
    expect((await connect("channel=user:missing&workspace=missing")).status).toBe(404);

    const { next } = await listen("channel=user:tutor&channel=user:admin&channel=chat:foreign&workspace=tutor");
    expect(await next()).toEqual({ kind: "ready" });

    expect([...active].sort()).toEqual(["access:admin", "access:tutor", "user:tutor"]);
    await announceAccessChange(realtime, tutor.userId);
    expect(adminCalls).toEqual([{ procedure: "realtime.connect", access: "read", targetId: "chat:foreign" }]);
  });

  it("refuses a malformed list of channels, the internal ones included", async () => {
    const tooMany = Array.from({ length: 21 }, (_, index) => `channel=chat:${index}`).join("&");
    for (const query of ["", "channel=access:tutor", "channel=chat:", "channel=chat:a:b", "channel=chat:*", tooMany]) {
      expect((await connect(query)).status).toBe(400);
    }
  });
});
