export type RealtimeJsonType =
  string | number | boolean | null | RealtimeJsonType[] | { [key: string]: RealtimeJsonType };

export type RealtimeEventType = { type: string; data?: RealtimeJsonType };

export type RealtimeListenerType = (channel: string, event: RealtimeEventType) => void;

export type RealtimePortType = {
  publish: (channel: string, event: RealtimeEventType) => Promise<void>;
  subscribe: (subscription: {
    channels: string[];
    onEvent: RealtimeListenerType;
    onInterrupted: () => void;
  }) => Promise<{ unsubscribe: () => Promise<void> }>;
};
