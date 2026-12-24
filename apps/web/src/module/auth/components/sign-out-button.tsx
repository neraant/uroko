"use client";

import { Button } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useState } from "react";
import { authTexts } from "@/module/auth/const/texts.const";
import { toAuthErrorMessage } from "@/module/auth/utils/auth-error.message";
import { useSessionChange } from "@/module/auth/utils/use-session-change";
import { authClient } from "@/shared/auth/auth.client";
import { routes } from "@/shared/routes.const";

export function SignOutButton() {
  const changeSession = useSessionChange();
  const [isPending, setIsPending] = useState(false);

  async function signOut() {
    setIsPending(true);
    const { error } = await authClient.signOut();

    if (error) {
      setIsPending(false);
      toast.add({ title: toAuthErrorMessage(error), type: "error" });
      return;
    }

    changeSession(routes.signIn);
  }

  return (
    <Button variant="outline" disabled={isPending} onClick={signOut}>
      {authTexts.currentUser.signOut}
    </Button>
  );
}
