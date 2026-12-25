import { useQueryClient } from "@tanstack/react-query";
import { orpc } from "@/shared/orpc/orpc.client";

export function useRefreshAccounts(): () => Promise<unknown> {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: orpc.billing.key() }),
      queryClient.invalidateQueries({ queryKey: orpc.student.list.key() }),
    ]);
}
