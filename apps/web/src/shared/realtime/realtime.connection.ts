import type { ChannelType, RealtimeEventType, RealtimeMessageType } from "@workspace/contract/shared/realtime.schema";
import type { OpenStreamType, StreamEndType } from "@/shared/realtime/realtime.stream";

const CHANGE_DELAY_MS = 50;
const OVERLAP_MS = 1_000;
const HIDDEN_LIMIT_MS = 60_000;
const STABLE_AFTER_MS = 10_000;
const FIRST_RETRY_MS = 1_000;
const MAX_RETRY_MS = 30_000;

type ListenerType = {
  channel: ChannelType;
  onEvent: (event: RealtimeEventType) => void;
  onSync: () => void;
  keepWhenHidden: boolean;
};

type SubscriptionType = ListenerType & { needsSync: boolean };

type StreamType = { channels: Set<ChannelType>; readyAt: number; close: () => void };

export class RealtimeConnection {
  private readonly subscriptions = new Set<SubscriptionType>();
  private ready: StreamType | null = null;
  private opening: StreamType | null = null;
  private overlapping: StreamType | null = null;
  private failures = 0;
  private isHiddenForLong = false;
  private changeTimer?: ReturnType<typeof setTimeout>;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private overlapTimer?: ReturnType<typeof setTimeout>;
  private hiddenTimer?: ReturnType<typeof setTimeout>;

  constructor(private readonly openStream: OpenStreamType) {}

  subscribe(listener: ListenerType): () => void {
    const subscription = { ...listener, needsSync: true };
    this.subscriptions.add(subscription);
    this.updateSoon();
    return () => {
      this.subscriptions.delete(subscription);
      this.updateSoon();
    };
  }

  setHidden(isHidden: boolean): void {
    clearTimeout(this.hiddenTimer);
    if (isHidden) {
      this.hiddenTimer = setTimeout(() => {
        this.isHiddenForLong = true;
        this.update();
      }, HIDDEN_LIMIT_MS);
    } else if (this.isHiddenForLong) {
      this.isHiddenForLong = false;
      this.update();
    }
  }

  restart(): void {
    this.failures = 0;
    this.closeStreams();
    this.update();
  }

  private updateSoon(): void {
    clearTimeout(this.changeTimer);
    this.changeTimer = setTimeout(() => this.update(), CHANGE_DELAY_MS);
  }

  private update(): void {
    if (!this.isNeeded()) {
      this.closeStreams();
      return;
    }
    this.syncReadyChannels();
    const channels = new Set([...this.subscriptions].map(({ channel }) => channel));
    const latest = this.opening ?? this.ready;
    if (!latest || [...channels].some((channel) => !latest.channels.has(channel))) {
      this.open(channels);
    }
  }

  private isNeeded(): boolean {
    const subscriptions = [...this.subscriptions];
    return this.isHiddenForLong ? subscriptions.some(({ keepWhenHidden }) => keepWhenHidden) : subscriptions.length > 0;
  }

  private open(channels: Set<ChannelType>): void {
    clearTimeout(this.retryTimer);
    this.opening?.close();
    const { close } = this.openStream({
      channels: [...channels],
      onMessage: (message) => this.handleMessage(stream, message),
      onEnd: (reason) => this.handleEnd(stream, reason),
    });
    const stream: StreamType = { channels, close, readyAt: 0 };
    this.opening = stream;
  }

  private handleMessage(stream: StreamType, message: RealtimeMessageType): void {
    switch (message.kind) {
      case "ready":
        this.switchWithOverlap(stream);
        break;
      case "event":
        this.listeners(message.channel).forEach(({ onEvent }) => notify(() => onEvent(message.event)));
        break;
      case "accessChanged":
        message.channels.flatMap((channel) => this.listeners(channel)).forEach(({ onSync }) => notify(onSync));
        break;
    }
  }

  private switchWithOverlap(stream: StreamType): void {
    this.closeOverlapping();
    this.overlapping = this.ready;
    this.overlapTimer = setTimeout(() => this.closeOverlapping(), OVERLAP_MS);
    this.ready = Object.assign(stream, { readyAt: Date.now() });
    this.opening = null;
    this.syncReadyChannels();
  }

  private handleEnd(stream: StreamType, reason: StreamEndType): void {
    if (stream === this.overlapping) {
      this.overlapping = null;
      return;
    }
    if (stream === this.ready) {
      this.ready = null;
      this.subscriptions.forEach((subscription) => (subscription.needsSync = true));
    } else {
      this.opening = null;
    }

    if (reason === "refused") {
      this.subscriptions.forEach(({ onSync }) => notify(onSync));
    } else if (!this.opening) {
      const wasStable = stream.readyAt > 0 && Date.now() - stream.readyAt >= STABLE_AFTER_MS;
      this.failures = wasStable ? 0 : this.failures + 1;
      this.retryLater();
    }
  }

  private retryLater(): void {
    const limit = this.failures === 0 ? FIRST_RETRY_MS : FIRST_RETRY_MS * 2 ** this.failures;
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.update(), Math.min(limit, MAX_RETRY_MS) * Math.random());
  }

  private syncReadyChannels(): void {
    for (const subscription of this.subscriptions) {
      if (subscription.needsSync && this.ready?.channels.has(subscription.channel)) {
        subscription.needsSync = false;
        notify(subscription.onSync);
      }
    }
  }

  private closeStreams(): void {
    clearTimeout(this.retryTimer);
    this.closeOverlapping();
    this.opening?.close();
    this.ready?.close();
    this.opening = null;
    this.ready = null;
    this.subscriptions.forEach((subscription) => (subscription.needsSync = true));
  }

  private closeOverlapping(): void {
    clearTimeout(this.overlapTimer);
    this.overlapping?.close();
    this.overlapping = null;
  }

  private listeners(channel: ChannelType): SubscriptionType[] {
    return [...this.subscriptions].filter((subscription) => subscription.channel === channel);
  }
}

function notify(listener: () => void): void {
  try {
    listener();
  } catch (error) {
    reportError(error);
  }
}
