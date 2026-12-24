import { toast } from "@workspace/design-system/components/ui/toast";
import { authClient } from "@/shared/auth/auth.client";
import { useSessionChange } from "@/shared/auth/use-session-change";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { routes } from "@/shared/routes.const";

export function useSignOut() {
  const toErrorMessage = useErrorMessage();
  const changeSession = useSessionChange();

  return async () => {
    const { error } = await authClient.signOut();

    if (error) {
      toast.add({ title: toErrorMessage(error), type: "error" });
      return;
    }

    changeSession(routes.signIn);
  };
}
