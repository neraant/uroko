import { createClient } from "@redis/client";
import type { RealtimeEventType } from "@workspace/contract/shared/realtime.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

const PUBLISH_TIMEOUT_MS = 2_000;
const PING_INTERVAL_MS = 20_000;
const SOCKET_TIMEOUT_MS = 50_000;
const MAX_RECONNECT_PAUSE_MS = 2_000;

export function createRedisRealtime(url: string, logger: LoggerType): RealtimePortType {
  const interruptions = new Set<() => void>();
  const inChannelOrder = createKeyedQueue();

  function connect() {
    const newClient = createClient({
      url,
      pingInterval: PING_INTERVAL_MS,
      socket: {
        socketTimeout: SOCKET_TIMEOUT_MS,
        // The default strategy of the client never reconnects after a socket timeout.
        reconnectStrategy: (retries) => Math.min(50 * 2 ** retries, MAX_RECONNECT_PAUSE_MS) + Math.random() * 200,
      },
    });
    newClient.on("error", (err: unknown) => {
      logger.warn({ err }, "redis connection lost");
      const interrupted = [...interruptions];
      interruptions.clear();
      interrupted.forEach((onInterrupted) => onInterrupted());
    });
    newClient.connect().catch((err: unknown) => logger.error({ err }, "redis connection closed"));
    return newClient;
  }

  let client: ReturnType<typeof connect> | undefined;
  const getClient = () => (client ??= connect());

  async function publishWithOneRetry(channel: string, message: string): Promise<void> {
    const options = { abortSignal: AbortSignal.timeout(PUBLISH_TIMEOUT_MS), rejectInFlight: true };
    const send = () => getClient().withCommandOptions(options).publish(channel, message);
    await send().catch(send);
  }

  return {
    publish: async (channel, event) => {
      try {
        await publishWithOneRetry(channel, JSON.stringify(event));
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
      interruptions.add(interrupt);
      try {
        await inChannelOrder(channel, () => getClient().subscribe(channel, listener));
      } catch (err) {
        interruptions.delete(interrupt);
        throw err;
      }
      return {
        unsubscribe: async () => {
          interruptions.delete(interrupt);
          await inChannelOrder(channel, () => getClient().unsubscribe(channel, listener));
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
