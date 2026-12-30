import { useQueryClient } from "@tanstack/react-query";
import { orpc } from "@/shared/orpc/orpc.client";

export function useRefreshLesson(): () => Promise<unknown> {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [orpc.lesson.key(), orpc.call.key(), orpc.billing.key()].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}
