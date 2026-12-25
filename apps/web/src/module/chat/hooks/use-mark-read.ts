import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { orpc } from "@/shared/orpc/orpc.client";

/** Marks the chat as read while the tab is visible: a message in a hidden tab has not been seen. */
export function useMarkRead(chatId: string, position: number | undefined) {
  const queryClient = useQueryClient();
  const { mutate } = useMutation(
    orpc.chat.markRead.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.chat.list.key() }),
    }),
  );

  useEffect(() => {
    if (position === undefined) {
      return;
    }

    function markIfVisible() {
      if (document.visibilityState === "visible" && position !== undefined) {
        document.removeEventListener("visibilitychange", markIfVisible);
        mutate({ id: chatId, position });
      }
    }

    document.addEventListener("visibilitychange", markIfVisible);
    markIfVisible();
    return () => document.removeEventListener("visibilitychange", markIfVisible);
  }, [chatId, position, mutate]);
}
