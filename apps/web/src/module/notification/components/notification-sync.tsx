"use client";

import { useQueryClient } from "@tanstack/react-query";
import { orpc } from "@/shared/orpc/orpc.client";
import { useUserChannel } from "@/shared/realtime/use-user-channel";

export function NotificationSync() {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: orpc.notification.countUnread.key() });
    void queryClient.invalidateQueries({ queryKey: orpc.notification.list.key() });
  };
  useUserChannel({
    onEvent: ({ type }) => {
      if (type === "notification.changed") {
        refresh();
      }
    },
    onSync: refresh,
  });

  return null;
}
