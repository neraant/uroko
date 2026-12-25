import type { LoggerType } from "#src/shared/log/app.logger";
import type { RealtimeListenerType, RealtimePortType } from "#src/shared/service/realtime/realtime.port";

type SubscriptionType = { channel: string; listener: RealtimeListenerType };

declare global {
  // Hot reload recreates the adapter while open connections keep listening.
  var __realtimeSubscriptions: Set<SubscriptionType> | undefined;
}

export function createDevRealtime(logger: LoggerType): RealtimePortType {
  const subscriptions = (globalThis.__realtimeSubscriptions ??= new Set());

  return {
    publish: (channel, event) => {
      for (const { channel: subscribed, listener } of [...subscriptions]) {
        if (subscribed !== channel) {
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
    subscribe: ({ channel, onEvent }) => {
      const subscription = { channel, listener: onEvent };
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
