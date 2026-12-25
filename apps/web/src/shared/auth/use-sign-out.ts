import { toast } from "@workspace/design-system/components/ui/toast";
import { unsentMessages } from "@/shared/auth/unsent-messages.store";
import { authClient } from "@/shared/auth/auth.client";
import { beginSessionChange, endSessionChange } from "@/shared/auth/session-change";
import { useSessionChange } from "@/shared/auth/use-session-change";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { routes } from "@/shared/routes.const";

export function useSignOut() {
  const toErrorMessage = useErrorMessage();
  const changeSession = useSessionChange();

  return async () => {
    beginSessionChange();
    const { error } = await authClient.signOut();

    if (error) {
      endSessionChange();
      toast.add({ title: toErrorMessage(error), type: "error" });
      return;
    }

    unsentMessages.clear();
    changeSession(routes.signIn);
  };
}
