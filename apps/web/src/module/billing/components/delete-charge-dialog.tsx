"use client";

import { useMutation } from "@tanstack/react-query";
import type { ChargeDtoType } from "@workspace/contract/billing/charge.schema";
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
import { useRefreshAccounts } from "@/module/billing/utils/use-refresh-accounts";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type DeleteChargeDialogProps = {
  charge: ChargeDtoType;
};

export function DeleteChargeDialog({ charge }: DeleteChargeDialogProps) {
  const t = useTranslations("billing.charge");
  const toErrorMessage = useErrorMessage();
  const refreshAccounts = useRefreshAccounts();
  const { mutate, isPending, error, reset } = useMutation(
    orpc.billing.charge.delete.mutationOptions({
      onSuccess: () => refreshAccounts(),
    }),
  );

  return (
    <AlertDialog onOpenChange={reset}>
      <AlertDialogTrigger render={<Button variant="ghost" />}>{t("delete.open")}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("delete.title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("delete.description", { name: charge.description ?? "" })}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormError>{error && toErrorMessage(error)}</FormError>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>{t("cancel")}</AlertDialogClose>
          <SubmitButton
            type="button"
            variant="destructive"
            loading={isPending}
            onClick={() => mutate({ id: charge.id })}
          >
            {t("delete.submit")}
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
