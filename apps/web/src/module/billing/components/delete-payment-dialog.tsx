"use client";

import { useMutation } from "@tanstack/react-query";
import type { PaymentDtoType } from "@workspace/contract/billing/payment.schema";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/design-system/components/ui/alert-dialog";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";
import { useRefreshAccounts } from "@/module/billing/utils/use-refresh-accounts";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type DeletePaymentDialogProps = {
  open: boolean;
  onClose: () => void;
  payment: PaymentDtoType;
};

export function DeletePaymentDialog({ open, onClose, payment }: DeletePaymentDialogProps) {
  const t = useTranslations("billing.payment");
  const { money, day } = useBillingFormat();
  const toErrorMessage = useErrorMessage();
  const refreshAccounts = useRefreshAccounts();
  const { mutate, isPending, error } = useMutation(
    orpc.billing.deletePayment.mutationOptions({
      onSuccess: () => refreshAccounts(),
    }),
  );

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deletion.title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("deletion.description", {
              amount: money(payment.amount, payment.currency),
              date: day(payment.paidOn),
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <FormError>{toErrorMessage(error)}</FormError>}
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" disabled={isPending} />}>{t("cancel")}</AlertDialogClose>
          <SubmitButton
            type="button"
            variant="destructive"
            loading={isPending}
            onClick={() => mutate({ id: payment.id })}
          >
            {t("delete")}
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
