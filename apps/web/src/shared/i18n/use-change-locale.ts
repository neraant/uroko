import { ORPCError } from "@orpc/client";
import { useQueryClient } from "@tanstack/react-query";
import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTransition } from "react";
import { NetworkError } from "@/shared/error/network.error";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { rememberChosenLocale } from "@/shared/i18n/chosen-locale";
import { changeLocale } from "@/shared/i18n/locale.action";
import { orpc } from "@/shared/orpc/orpc.client";

export function useChangeLocale() {
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  function change(locale: LocaleType) {
    startTransition(async () => {
      try {
        await saveToProfile(locale);
        await queryClient.invalidateQueries({ queryKey: orpc.profile.get.key() });
        await changeLocale(locale);
      } catch (error) {
        toast.add({ title: toErrorMessage(error instanceof TypeError ? new NetworkError() : error), type: "error" });
      }
    });
  }

  return { change, isPending };
}

// Signed-out pages switch the language too: there the choice waits for the sign-in.
async function saveToProfile(locale: LocaleType): Promise<void> {
  try {
    await orpc.profile.update.call({ locale });
  } catch (error) {
    if (!(error instanceof ORPCError && error.code === "UNAUTHORIZED")) {
      throw error;
    }
    rememberChosenLocale(locale);
  }
}
