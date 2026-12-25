"use client";

import { createContext, type PropsWithChildren, useEffect, useState } from "react";
import { RealtimeConnection } from "@/shared/realtime/realtime.connection";
import { openRealtimeStream } from "@/shared/realtime/realtime.stream";

export const RealtimeContext = createContext<RealtimeConnection | null>(null);

export function RealtimeProvider({ children }: PropsWithChildren) {
  const [connection] = useState(() => new RealtimeConnection(openRealtimeStream));

  useEffect(() => {
    const onVisibilityChange = () => connection.setHidden(document.hidden);
    const onOnline = () => connection.restart();
    onVisibilityChange();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("online", onOnline);
    };
  }, [connection]);

  return <RealtimeContext value={connection}>{children}</RealtimeContext>;
}
