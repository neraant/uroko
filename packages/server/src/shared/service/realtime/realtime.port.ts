export type RealtimeJsonType =
  string | number | boolean | null | RealtimeJsonType[] | { [key: string]: RealtimeJsonType };

export type RealtimeEventType = { type: string; data?: RealtimeJsonType };

export type RealtimeListenerType = (channel: string, event: RealtimeEventType) => void;

export type RealtimePortType = {
  publish: (channel: string, event: RealtimeEventType) => Promise<void>;
  /** Resolves once the subscription is active. The returned function ends it. */
  subscribe: (channels: string[], listener: RealtimeListenerType) => Promise<() => Promise<void>>;
};
