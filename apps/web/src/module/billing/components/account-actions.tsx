"use client";

import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/design-system/components/ui/dialog";
import { useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { PaymentDialog } from "@/module/billing/components/payment-dialog";
import { PaymentHistory } from "@/module/billing/components/payment-history";

type AccountActionsProps = {
  studentId: string;
  currency: CurrencyType;
};

export function AccountActions({ studentId, currency }: AccountActionsProps) {
  const t = useTranslations("billing");
  const [isRecording, setIsRecording] = useState(false);

  return (
    <>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>{t("history.open")}</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("history.open")}</DialogTitle>
            <DialogDescription>{t("history.description")}</DialogDescription>
          </DialogHeader>
          <Suspense fallback={<PaymentHistory.Skeleton />}>
            <PaymentHistory studentId={studentId} />
          </Suspense>
        </DialogContent>
      </Dialog>
      <Button onClick={() => setIsRecording(true)}>{t("payment.record")}</Button>
      <PaymentDialog
        open={isRecording}
        onClose={() => setIsRecording(false)}
        studentId={studentId}
        currency={currency}
      />
    </>
  );
}
