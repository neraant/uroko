import { useEffect, useState, useSyncExternalStore } from "react";
import type { CallDevicesType } from "@/module/call/utils/call-devices.type";
import { CallConnection } from "@/module/call/utils/call.connection";
import { orpc } from "@/shared/orpc/orpc.client";

export function useCallRoom(lessonId: string, devices: CallDevicesType) {
  const [connection] = useState(
    () => new CallConnection(devices, (signal) => orpc.call.join.call({ id: lessonId }, { signal })),
  );
  const state = useSyncExternalStore(connection.subscribe, connection.getState);

  useEffect(() => {
    connection.open();
    return () => connection.close();
  }, [connection]);

  return { state, connection };
}
