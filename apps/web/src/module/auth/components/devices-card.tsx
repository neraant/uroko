"use client";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/design-system/components/ui/alert-dialog";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { authClient } from "@/shared/auth/auth.client";
import { beginSessionChange, endSessionChange } from "@/shared/auth/session-change";
import { unsentMessages } from "@/shared/auth/unsent-messages.store";
import { useSessionChange } from "@/shared/auth/use-session-change";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { routes } from "@/shared/routes.const";

export function DevicesCard() {
  const t = useTranslations("auth.devices");
  const toErrorMessage = useErrorMessage();
  const changeSession = useSessionChange();
  const [errorMessage, setErrorMessage] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function signOutEverywhere() {
    startTransition(async () => {
      beginSessionChange();
      const { error } = await authClient.revokeSessions();
      if (error) {
        endSessionChange();
        setErrorMessage(toErrorMessage(error));
        return;
      }
      unsentMessages.clear();
      changeSession(routes.signIn);
    });
  }

  return (
    <Card as="section" padding="lg" gap="md">
      <Card.Header>
        <Card.Title variant="heading-sm" as="h2">
          {t("title")}
        </Card.Title>
        <Card.Description>{t("description")}</Card.Description>
      </Card.Header>
      <Card.Footer>
        <AlertDialog onOpenChange={() => setErrorMessage(undefined)}>
          <AlertDialogTrigger render={<Button variant="outline" />}>{t("signOut")}</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("confirm.title")}</AlertDialogTitle>
              <AlertDialogDescription>{t("confirm.description")}</AlertDialogDescription>
            </AlertDialogHeader>
            <FormError>{errorMessage}</FormError>
            <AlertDialogFooter>
              <AlertDialogClose render={<Button variant="outline" />}>{t("confirm.cancel")}</AlertDialogClose>
              <SubmitButton type="button" variant="destructive" loading={isPending} onClick={signOutEverywhere}>
                {t("confirm.submit")}
              </SubmitButton>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Card.Footer>
    </Card>
  );
}
