import type { ChannelType, RealtimeEventType } from "@workspace/contract/shared/realtime.schema";
import { use, useEffect, useEffectEvent } from "react";
import { RealtimeContext } from "@/shared/realtime/realtime.provider";

export type ChannelHandlersType = {
  onEvent: (event: RealtimeEventType) => void;
  onSync: () => void;
  keepWhenHidden?: boolean;
};

export function useChannel(
  channel: ChannelType | undefined,
  { onEvent, onSync, keepWhenHidden = false }: ChannelHandlersType,
): void {
  const connection = use(RealtimeContext);
  const handleEvent = useEffectEvent(onEvent);
  const handleSync = useEffectEvent(onSync);

  useEffect(() => {
    if (!connection || !channel) {
      return;
    }
    return connection.subscribe({
      channel,
      keepWhenHidden,
      onEvent: (event) => handleEvent(event),
      onSync: () => handleSync(),
    });
  }, [connection, channel, keepWhenHidden]);
}
