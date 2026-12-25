"use client";

import type { PaymentDtoType } from "@workspace/contract/billing/payment.schema";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/design-system/components/ui/dropdown-menu";
import { EllipsisVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { DeletePaymentDialog } from "@/module/billing/components/delete-payment-dialog";
import { PaymentDialog } from "@/module/billing/components/payment-dialog";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";

type PaymentActionsProps = {
  studentId: string;
  payment: PaymentDtoType;
};

export function PaymentActions({ studentId, payment }: PaymentActionsProps) {
  const t = useTranslations("billing.payment");
  const { money, day } = useBillingFormat();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const close = () => setDialog(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={t("actions", { amount: money(payment.amount, payment.currency), date: day(payment.paidOn) })}
          render={<Button variant="ghost" size="icon" />}
        >
          <EllipsisVerticalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setDialog("edit")}>
            <PencilIcon />
            {t("edit")}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
            <Trash2Icon />
            {t("delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PaymentDialog
        open={dialog === "edit"}
        onClose={close}
        studentId={studentId}
        currency={payment.currency}
        payment={payment}
      />
      <DeletePaymentDialog open={dialog === "delete"} onClose={close} payment={payment} />
    </>
  );
}
