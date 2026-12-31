import { useQueryClient } from "@tanstack/react-query";
import { orpc } from "@/shared/orpc/orpc.client";

export function useRefreshStudent(): () => Promise<unknown> {
  const queryClient = useQueryClient();

  return () =>
    Promise.all(
      [orpc.student, orpc.group, orpc.lesson, orpc.chat].map((module) =>
        queryClient.invalidateQueries({ queryKey: module.key() }),
      ),
    );
}
