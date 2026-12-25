"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

export function DisconnectGoogleDialog() {
  const t = useTranslations("google.disconnect");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation(
    orpc.google.disconnect.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.google.key() }),
    }),
  );

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" className="self-start" />}>{t("open")}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("description")}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormError>{error && toErrorMessage(error)}</FormError>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>{t("cancel")}</AlertDialogClose>
          <SubmitButton type="button" variant="destructive" loading={isPending} onClick={() => mutate({})}>
            {t("submit")}
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
