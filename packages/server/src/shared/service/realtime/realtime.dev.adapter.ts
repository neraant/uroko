import type { LoggerType } from "#src/shared/log/app.logger";
import type { RealtimeListenerType, RealtimePortType } from "#src/shared/service/realtime/realtime.port";

type SubscriptionType = { channels: Set<string>; listener: RealtimeListenerType };

declare global {
  // Hot reload recreates the adapter while open connections keep listening.
  var __realtimeSubscriptions: Set<SubscriptionType> | undefined;
}

export function createDevRealtime(logger: LoggerType): RealtimePortType {
  const subscriptions = (globalThis.__realtimeSubscriptions ??= new Set());

  return {
    publish: (channel, event) => {
      for (const { channels, listener } of [...subscriptions]) {
        if (!channels.has(channel)) {
          continue;
        }
        try {
          listener(channel, event);
        } catch (err) {
          logger.warn({ err }, "realtime listener failed");
        }
      }
      return Promise.resolve();
    },
    subscribe: ({ channels, onEvent }) => {
      const subscription = { channels: new Set(channels), listener: onEvent };
      subscriptions.add(subscription);
      return Promise.resolve({
        unsubscribe: () => {
          subscriptions.delete(subscription);
          return Promise.resolve();
        },
      });
    },
  };
}
