"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import type { ChargeDtoType } from "@workspace/contract/billing/charge.schema";
import { MoneyField } from "@workspace/design-system/components/forms/money-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/design-system/components/ui/dialog";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { chargeDiscountFormSchema, type ChargeDiscountFormType } from "@/module/billing/schema/charge.schema";
import { isDiscountTooLarge } from "@/module/billing/utils/charge-form.error";
import { useRefreshAccounts } from "@/module/billing/utils/use-refresh-accounts";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type ChargeDiscountDialogProps = {
  charge: ChargeDtoType;
};

export function ChargeDiscountDialog({ charge }: ChargeDiscountDialogProps) {
  const t = useTranslations("billing.charge.discount");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="outline" />}>{t("open")}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>
        <ChargeDiscountForm charge={charge} onSaved={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ChargeDiscountForm({ charge, onSaved }: ChargeDiscountDialogProps & { onSaved: () => void }) {
  const t = useTranslations("billing.charge");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const refreshAccounts = useRefreshAccounts();
  const { control, handleSubmit, setError, formState } = useForm<ChargeDiscountFormType>({
    resolver: zodResolver(chargeDiscountFormSchema, { error: toIssueText }),
    defaultValues: { id: charge.id, discount: charge.discount || null },
  });
  const { mutate, isPending } = useMutation(
    orpc.billing.charge.setLessonDiscount.mutationOptions({
      onSuccess: async () => {
        await refreshAccounts();
        onSaved();
      },
      onError: (error) => setError(isDiscountTooLarge(error) ? "discount" : "root", { message: toErrorMessage(error) }),
    }),
  );

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(({ id, discount }) => mutate({ id, discount: discount ?? 0 }))}
    >
      <Column gap="md">
        <FormError>{formState.errors.root?.message}</FormError>
        <MoneyField
          control={control}
          name="discount"
          label={t("fields.discount")}
          description={t("fields.discountHint")}
          currency={charge.currency}
        />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t("cancel")}</DialogClose>
          <SubmitButton loading={isPending}>{t("save")}</SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
