import { useQueryClient } from "@tanstack/react-query";
import { orpc } from "@/shared/orpc/orpc.client";
import { useUserChannel } from "@/shared/realtime/use-user-channel";

export function useLiveChats(): void {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: orpc.chat.key() });

  useUserChannel({
    onEvent: ({ type }) => {
      if (type === "chat.changed") {
        refresh();
      }
    },
    onSync: refresh,
  });
}
