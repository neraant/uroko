import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { beginSessionChange, endSessionChange } from "@/shared/auth/session-change";
import { routes } from "@/shared/routes.const";

export function useSessionChange() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return (path: string) => {
    beginSessionChange();
    queryClient.clear();
    router.replace(path);
    const [nextPath] = path.split("?");
    if (nextPath !== routes.signIn || window.location.pathname === nextPath) {
      router.refresh();
      endSessionChange();
    }
  };
}
