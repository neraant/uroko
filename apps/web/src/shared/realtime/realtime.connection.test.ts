import type { ChannelType, RealtimeMessageType } from "@workspace/contract/shared/realtime.schema";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RealtimeConnection } from "@/shared/realtime/realtime.connection";
import type { OpenStreamType } from "@/shared/realtime/realtime.stream";

type FakeStreamType = Parameters<OpenStreamType>[0] & { isClosed: boolean };

const MINUTE_MS = 60_000;

describe("RealtimeConnection", () => {
  let streams: FakeStreamType[];
  let calls: string[];
  let connection: RealtimeConnection;

  beforeEach(() => {
    vi.useFakeTimers();
    streams = [];
    calls = [];
    connection = new RealtimeConnection((request) => {
      const stream = { ...request, isClosed: false };
      streams.push(stream);
      return { close: () => void (stream.isClosed = true) };
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const listen = (channel: ChannelType, keepWhenHidden = false) =>
    connection.subscribe({
      channel,
      keepWhenHidden,
      onEvent: ({ type }) => calls.push(`${channel} ${type}`),
      onSync: () => calls.push(`${channel} sync`),
    });

  const settle = () => vi.advanceTimersByTime(100);
  const open = () => streams.filter(({ isClosed }) => !isClosed);
  const takeCalls = () => calls.splice(0);
  const event = (channel: ChannelType, type: string): RealtimeMessageType => ({
    kind: "event",
    channel,
    event: { type },
  });

  function latest(): FakeStreamType {
    const stream = streams.at(-1);
    if (!stream) {
      throw new Error("No stream was opened");
    }
    return stream;
  }

  function becomeReady(): FakeStreamType {
    settle();
    const stream = latest();
    stream.onMessage({ kind: "ready" });
    return stream;
  }

  it("opens one stream for all channels and loads the state once it listens", () => {
    listen("user:1");
    listen("chat:1");
    settle();
    expect(streams.map(({ channels }) => channels)).toEqual([["user:1", "chat:1"]]);
    expect(takeCalls()).toEqual([]);

    const stream = becomeReady();
    stream.onMessage(event("chat:1", "message"));

    expect(takeCalls()).toEqual(["user:1 sync", "chat:1 sync", "chat:1 message"]);
  });

  it("keeps the old stream until the new one listens, and loads only the new channel", () => {
    listen("user:1");
    const first = becomeReady();
    takeCalls();

    listen("chat:1");
    settle();
    first.onMessage(event("user:1", "notification"));
    expect(open()).toHaveLength(2);

    becomeReady();
    vi.advanceTimersByTime(2_000);

    expect(takeCalls()).toEqual(["user:1 notification", "chat:1 sync"]);
    expect(first.isClosed).toBe(true);
    expect(open()).toHaveLength(1);
  });

  it("loads the state for a listener that returns to a channel nobody listened to", () => {
    listen("user:1");
    const leave = listen("chat:1");
    becomeReady();
    leave();
    settle();
    takeCalls();

    listen("chat:1");
    settle();

    expect(takeCalls()).toEqual(["chat:1 sync"]);
    expect(streams).toHaveLength(1);
  });

  it("reconnects after a loss with growing pauses and loads what was missed", () => {
    listen("user:1");
    becomeReady().onEnd("lost");
    takeCalls();
    for (let attempt = 0; attempt < 10; attempt++) {
      vi.advanceTimersByTime(30_000);
      expect(open()).not.toHaveLength(0);
      latest().onEnd("lost");
    }
    expect(streams).toHaveLength(11);
    expect(takeCalls()).toEqual([]);

    vi.advanceTimersByTime(30_000);
    becomeReady();

    expect(takeCalls()).toEqual(["user:1 sync"]);
  });

  it("does not retry a refused connection and lets the page load the reason", () => {
    listen("user:1");
    settle();
    latest().onEnd("refused");
    vi.advanceTimersByTime(10 * MINUTE_MS);

    expect(streams).toHaveLength(1);
    expect(takeCalls()).toEqual(["user:1 sync"]);
  });

  it("disconnects a tab hidden for more than a minute and refreshes it when it is visible again", () => {
    listen("user:1");
    const first = becomeReady();
    takeCalls();

    connection.setHidden(true);
    vi.advanceTimersByTime(MINUTE_MS - 1);
    connection.setHidden(false);
    vi.advanceTimersByTime(MINUTE_MS);
    expect(first.isClosed).toBe(false);

    connection.setHidden(true);
    vi.advanceTimersByTime(MINUTE_MS);
    expect(open()).toEqual([]);

    connection.setHidden(false);
    becomeReady();
    expect(takeCalls()).toEqual(["user:1 sync"]);
  });

  it("stays connected in a hidden tab during a call and disconnects after it", () => {
    listen("user:1");
    const leaveCall = listen("lesson:1", true);
    becomeReady();

    connection.setHidden(true);
    vi.advanceTimersByTime(10 * MINUTE_MS);
    expect(open()).toHaveLength(1);

    leaveCall();
    settle();
    expect(open()).toEqual([]);
  });

  it("closes the stream when nobody listens", () => {
    const leave = listen("user:1");
    becomeReady();
    leave();
    settle();

    expect(open()).toEqual([]);
  });
});
