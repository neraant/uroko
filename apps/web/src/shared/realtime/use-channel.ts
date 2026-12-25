import type { ChannelType, RealtimeEventType } from "@workspace/contract/shared/realtime.schema";
import { use, useEffect, useEffectEvent } from "react";
import { RealtimeContext } from "@/shared/realtime/realtime.provider";

type ChannelHandlersType = {
  /** The same event may arrive twice. */
  onEvent: (event: RealtimeEventType) => void;
  /** Events may have been missed, or access has ended: load the current state. */
  onSync: () => void;
  /** Stay connected in a hidden tab, for example during a call. */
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
