import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTransition } from "react";
import { NetworkError } from "@/shared/error/network.error";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { changeLocale } from "@/shared/i18n/locale.action";

export function useChangeLocale() {
  const toErrorMessage = useErrorMessage();
  const [isPending, startTransition] = useTransition();

  function change(locale: LocaleType) {
    startTransition(async () => {
      try {
        await changeLocale(locale);
      } catch (error) {
        toast.add({ title: toErrorMessage(error instanceof TypeError ? new NetworkError() : error), type: "error" });
      }
    });
  }

  return { change, isPending };
}
