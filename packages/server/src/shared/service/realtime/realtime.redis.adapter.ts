import { createClient } from "@redis/client";
import type { RealtimeEventType } from "@workspace/contract/shared/realtime.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

const PUBLISH_TIMEOUT_MS = 2_000;
const PING_INTERVAL_MS = 20_000;
const PING_TIMEOUT_MS = 10_000;

export function createRedisRealtime(url: string, logger: LoggerType): RealtimePortType {
  let current: ReturnType<typeof connect> | undefined;
  const getConnection = () => (current ??= connect());

  function connect() {
    const client = createClient({ url, socket: { reconnectStrategy: false } });
    const interruptions = new Set<() => void>();

    // Every subscriber starts over after a loss, so a lost connection is replaced and not repaired.
    const drop = (err: unknown): void => {
      if (current !== connection) {
        return;
      }
      current = undefined;
      clearInterval(ping);
      logger.warn({ err }, "redis connection lost");
      if (client.isOpen) {
        client.destroy();
      }
      interruptions.forEach((onInterrupted) => onInterrupted());
    };
    const ping = setInterval(() => {
      client.withCommandOptions({ timeout: PING_TIMEOUT_MS, rejectInFlight: true }).ping().catch(drop);
    }, PING_INTERVAL_MS).unref();

    const connection = { client, drop, interruptions, inChannelOrder: createKeyedQueue() };
    client.on("error", drop);
    client.connect().catch(drop);
    return connection;
  }

  async function publishOnce(channel: string, message: string): Promise<void> {
    const { client, drop } = getConnection();
    const abortSignal = AbortSignal.timeout(PUBLISH_TIMEOUT_MS);
    try {
      await client.withCommandOptions({ abortSignal, rejectInFlight: true }).publish(channel, message);
    } catch (err) {
      if (abortSignal.aborted) {
        drop(err);
      }
      throw err;
    }
  }

  return {
    publish: async (channel, event) => {
      try {
        const send = () => publishOnce(channel, JSON.stringify(event));
        await send().catch(send);
      } catch (err) {
        logger.warn({ err }, "realtime event not published");
      }
    },

    subscribe: async ({ channel, onEvent, onInterrupted }) => {
      const listener = (message: string): void => {
        try {
          onEvent(channel, JSON.parse(message) as RealtimeEventType);
        } catch (err) {
          logger.warn({ err }, "realtime listener failed");
        }
      };
      const interrupt = () => onInterrupted();
      const connection = getConnection();
      const { client, interruptions, inChannelOrder } = connection;
      interruptions.add(interrupt);
      try {
        await inChannelOrder(channel, () => client.subscribe(channel, listener));
      } catch (err) {
        interruptions.delete(interrupt);
        throw err;
      }
      return {
        unsubscribe: async () => {
          interruptions.delete(interrupt);
          try {
            await inChannelOrder(channel, () => client.unsubscribe(channel, listener));
          } catch (err) {
            if (current === connection) {
              throw err;
            }
          }
        },
      };
    },
  };
}

// The client loses a new listener if another one leaves the channel while SUBSCRIBE is on its way.
function createKeyedQueue() {
  const tails = new Map<string, Promise<void>>();

  return (key: string, work: () => Promise<void>): Promise<void> => {
    const turn = (tails.get(key) ?? Promise.resolve()).then(work);
    const tail = turn
      .catch(() => undefined)
      .then(() => {
        if (tails.get(key) === tail) {
          tails.delete(key);
        }
      });
    tails.set(key, tail);
    return turn;
  };
}
