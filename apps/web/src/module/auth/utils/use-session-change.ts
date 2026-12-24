import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

export function useSessionChange() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return (path: string) => {
    queryClient.clear();
    router.replace(path);
    // Without `refresh` the Back button shows cached pages of the previous session.
    router.refresh();
  };
}
