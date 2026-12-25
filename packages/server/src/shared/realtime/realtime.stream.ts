import {
  type ChannelType,
  REALTIME_HEARTBEAT_MS,
  type RealtimeMessageType,
} from "@workspace/contract/shared/realtime.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { AppError } from "#src/shared/error/app.error";
import type { LoggerType } from "#src/shared/log/app.logger";
import { type FilterChannelsType, toAccessChannel } from "#src/shared/realtime/channel.access";
import type {
  RealtimeListenerType,
  RealtimePortType,
  RealtimeSubscriptionType,
} from "#src/shared/service/realtime/realtime.port";

const FUNCTION_LIMIT_MS = 300_000;
const CLOSE_MARGIN_MS = 15_000;
const MAX_UNREAD_BYTES = 4 * 1024 * 1024;

type RealtimeStreamDepsType = {
  realtime: RealtimePortType;
  logger: LoggerType;
  filterChannels: FilterChannelsType;
  userIds: string[];
  reopenScope: () => Promise<ScopeType>;
  onStop: () => void;
  channels: ChannelType[];
  signal: AbortSignal;
};

export function createRealtimeStream(deps: RealtimeStreamDepsType): ReadableStream<Uint8Array> {
  let connection: RealtimeConnection | undefined;
  return new ReadableStream<Uint8Array>(
    {
      start: (controller) => {
        connection = new RealtimeConnection(deps, controller);
        connection.open();
      },
      cancel: () => connection?.stop(),
    },
    new ByteLengthQueuingStrategy({ highWaterMark: MAX_UNREAD_BYTES }),
  );
}

class RealtimeConnection {
  private readonly encoder = new TextEncoder();
  private readonly accessSubscriptions = new Map<string, RealtimeSubscriptionType>();
  private readonly subscriptions = new Map<string, RealtimeSubscriptionType>();
  private readonly heartbeat = setInterval(() => this.write(":\n\n"), REALTIME_HEARTBEAT_MS);
  private readonly lifetime = setTimeout(() => this.close(), FUNCTION_LIMIT_MS - CLOSE_MARGIN_MS);
  private queue = Promise.resolve();
  private isStopped = false;

  constructor(
    private readonly deps: RealtimeStreamDepsType,
    private readonly controller: ReadableStreamDefaultController<Uint8Array>,
  ) {}

  open(): void {
    const { signal } = this.deps;
    signal.addEventListener("abort", this.close, { once: true });
    if (signal.aborted) {
      this.close();
    }
    this.runInOrder(() => this.connect());
  }

  readonly close = (): void => {
    if (!this.isStopped) {
      this.stop();
      this.controller.close();
    }
  };

  stop(): void {
    if (this.isStopped) {
      return;
    }
    this.isStopped = true;
    this.deps.onStop();
    clearInterval(this.heartbeat);
    clearTimeout(this.lifetime);
    this.deps.signal.removeEventListener("abort", this.close);
    void this.unsubscribe(this.accessSubscriptions, [...this.accessSubscriptions.keys()]);
    void this.unsubscribe(this.subscriptions, [...this.subscriptions.keys()]);
  }

  private async connect(): Promise<void> {
    await this.watchAccess();
    await this.listenToAllowed();
    this.send({ kind: "ready" });
  }

  private watchAccess(): Promise<void> {
    return this.subscribe(this.accessSubscriptions, this.deps.userIds.map(toAccessChannel), () =>
      this.runInOrder(() => this.recheckAccess()),
    );
  }

  private async recheckAccess(): Promise<void> {
    const changed = await this.listenToAllowed();
    if (changed.length > 0) {
      this.send({ kind: "accessChanged", channels: changed });
    }
  }

  private async listenToAllowed(): Promise<ChannelType[]> {
    const { channels, filterChannels, reopenScope } = this.deps;
    const allowed = await filterChannels(await reopenScope(), channels);
    const lost = channels.filter((channel) => this.subscriptions.has(channel) && !allowed.includes(channel));
    const gained = allowed.filter((channel) => !this.subscriptions.has(channel));

    void this.unsubscribe(this.subscriptions, lost);
    await this.subscribe(this.subscriptions, gained, (channel, event) =>
      this.runInOrder(() => {
        if (this.subscriptions.has(channel)) {
          this.send({ kind: "event", channel: channel as ChannelType, event });
        }
      }),
    );
    return [...lost, ...gained];
  }

  private runInOrder(work: () => void | Promise<void>): void {
    this.queue = this.queue
      .then(() => (this.isStopped ? undefined : work()))
      .catch((err: unknown) => {
        if (!(err instanceof AppError)) {
          this.deps.logger.error({ err }, "realtime connection failed");
        }
        this.close();
      });
  }

  private async subscribe(
    target: Map<string, RealtimeSubscriptionType>,
    channels: string[],
    onEvent: RealtimeListenerType,
  ): Promise<void> {
    await Promise.all(
      channels.map(async (channel) => {
        const subscription = await this.deps.realtime.subscribe({
          channel,
          onEvent,
          onInterrupted: this.close,
        });
        target.set(channel, subscription);
        if (this.isStopped) {
          await this.unsubscribe(target, [channel]);
        }
      }),
    );
  }

  private async unsubscribe(target: Map<string, RealtimeSubscriptionType>, channels: string[]): Promise<void> {
    const ended = channels.flatMap((channel) => target.get(channel) ?? []);
    channels.forEach((channel) => target.delete(channel));
    try {
      await Promise.all(ended.map((subscription) => subscription.unsubscribe()));
    } catch (err) {
      this.deps.logger.warn({ err }, "realtime channel not unsubscribed");
    }
  }

  private send(message: RealtimeMessageType): void {
    this.write(`data: ${JSON.stringify(message)}\n\n`);
  }

  private write(text: string): void {
    if (this.isStopped) {
      return;
    }
    this.controller.enqueue(this.encoder.encode(text));
    if ((this.controller.desiredSize ?? 0) <= 0) {
      this.deps.logger.warn("realtime client reads too slowly");
      this.close();
    }
  }
}
