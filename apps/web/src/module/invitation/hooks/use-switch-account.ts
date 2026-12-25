import { toast } from "@workspace/design-system/components/ui/toast";
import { useTransition } from "react";
import { authClient } from "@/shared/auth/auth.client";
import { unsentMessages } from "@/shared/auth/unsent-messages.store";
import { useSessionChange } from "@/shared/auth/use-session-change";
import { useErrorMessage } from "@/shared/error/use-error-message";

export function useSwitchAccount(returnPath: string) {
  const toErrorMessage = useErrorMessage();
  const changeSession = useSessionChange();
  const [isPending, startTransition] = useTransition();

  const switchAccount = () =>
    startTransition(async () => {
      const { error } = await authClient.signOut();
      if (error) {
        toast.add({ title: toErrorMessage(error), type: "error" });
        return;
      }
      unsentMessages.clear();
      changeSession(returnPath);
    });

  return { switchAccount, isPending };
}
