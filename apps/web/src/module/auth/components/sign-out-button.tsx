"use client";

import { Button } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useSessionChange } from "@/module/auth/utils/use-session-change";
import { authClient } from "@/shared/auth/auth.client";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { routes } from "@/shared/routes.const";

export function SignOutButton() {
  const t = useTranslations("auth.currentUser");
  const toErrorMessage = useErrorMessage();
  const changeSession = useSessionChange();
  const [isPending, setIsPending] = useState(false);

  async function signOut() {
    setIsPending(true);
    const { error } = await authClient.signOut();

    if (error) {
      setIsPending(false);
      toast.add({ title: toErrorMessage(error), type: "error" });
      return;
    }

    changeSession(routes.signIn);
  }

  return (
    <Button variant="outline" disabled={isPending} onClick={signOut}>
      {t("signOut")}
    </Button>
  );
}
