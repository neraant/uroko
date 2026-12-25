import { createClient } from "@redis/client";
import type { RealtimeEventType } from "@workspace/contract/shared/realtime.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

const PUBLISH_TIMEOUT_MS = 2_000;
const PING_INTERVAL_MS = 20_000;
const SOCKET_TIMEOUT_MS = 50_000;

export function createRedisRealtime(url: string, logger: LoggerType): RealtimePortType {
  const interruptions = new Set<() => void>();

  function connect() {
    // RESP3 lets one connection publish and listen.
    const newClient = createClient({
      url,
      RESP: 3,
      pingInterval: PING_INTERVAL_MS,
      socket: { socketTimeout: SOCKET_TIMEOUT_MS },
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

  return {
    publish: async (channel, event) => {
      const options = { abortSignal: AbortSignal.timeout(PUBLISH_TIMEOUT_MS), rejectInFlight: true };
      const send = () => getClient().withCommandOptions(options).publish(channel, JSON.stringify(event));
      try {
        // A connection that died while the instance was asleep fails only on the first command.
        await send().catch(send);
      } catch (err) {
        logger.warn({ err }, "realtime event not published");
      }
    },

    subscribe: async ({ channels, onEvent, onInterrupted }) => {
      const listener = (message: string, channel: string): void => {
        try {
          onEvent(channel, JSON.parse(message) as RealtimeEventType);
        } catch (err) {
          logger.warn({ err }, "realtime listener failed");
        }
      };
      const interrupt = () => onInterrupted();
      interruptions.add(interrupt);
      try {
        await getClient().subscribe(channels, listener);
      } catch (err) {
        interruptions.delete(interrupt);
        throw err;
      }
      return {
        unsubscribe: async () => {
          interruptions.delete(interrupt);
          await getClient().unsubscribe(channels, listener);
        },
      };
    },
  };
}
