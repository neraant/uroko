"use client";

import type { PaymentDtoType } from "@workspace/contract/billing/payment.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@workspace/design-system/components/ui/dialog";
import { useTranslations } from "next-intl";
import { PaymentForm } from "@/module/billing/components/payment-form";

type PaymentDialogProps = {
  open: boolean;
  onClose: () => void;
  studentId: string;
  currency: CurrencyType;
  payment?: PaymentDtoType;
};

export function PaymentDialog({ open, onClose, ...form }: PaymentDialogProps) {
  const t = useTranslations("billing.payment");

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t(form.payment ? "edit" : "record")}</DialogTitle>
        </DialogHeader>
        <PaymentForm onClose={onClose} {...form} />
      </DialogContent>
    </Dialog>
  );
}
