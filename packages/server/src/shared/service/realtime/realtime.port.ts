import type { RealtimeEventType } from "@workspace/contract/shared/realtime.schema";

export type RealtimeListenerType = (channel: string, event: RealtimeEventType) => void;

export type RealtimeSubscriptionType = { unsubscribe: () => Promise<void> };

export type RealtimePortType = {
  publish: (channel: string, event: RealtimeEventType) => Promise<void>;
  subscribe: (subscription: {
    channels: string[];
    onEvent: RealtimeListenerType;
    onInterrupted: () => void;
  }) => Promise<RealtimeSubscriptionType>;
};
