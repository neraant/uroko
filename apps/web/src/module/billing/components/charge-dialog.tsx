"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import type { ChargeDtoType } from "@workspace/contract/billing/charge.schema";
import { MoneyField } from "@workspace/design-system/components/forms/money-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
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
import { type ComponentProps, useState } from "react";
import { useForm } from "react-hook-form";
import { chargeFormSchema, type ChargeFormType } from "@/module/billing/schema/charge.schema";
import { isDiscountTooLarge } from "@/module/billing/utils/charge-form.error";
import { useRefreshAccounts } from "@/module/billing/utils/use-refresh-accounts";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type ChargeTargetProps = { studentId: string; charge?: undefined } | { studentId?: undefined; charge: ChargeDtoType };

type ChargeDialogProps = ChargeTargetProps & Pick<ComponentProps<typeof Button>, "variant">;

export function ChargeDialog({ variant, ...target }: ChargeDialogProps) {
  const t = useTranslations("billing.charge");
  const [isOpen, setIsOpen] = useState(false);
  const mode = target.charge ? "edit" : "create";

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant={variant} />}>{t(`${mode}.open`)}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t(`${mode}.title`)}</DialogTitle>
        </DialogHeader>
        <ChargeForm {...target} onSaved={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ChargeForm({ studentId, charge, onSaved }: ChargeTargetProps & { onSaved: () => void }) {
  const t = useTranslations("billing.charge");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const refreshAccounts = useRefreshAccounts();
  const { control, handleSubmit, setError, formState } = useForm<ChargeFormType>({
    resolver: zodResolver(chargeFormSchema, { error: toIssueText }),
    defaultValues: {
      description: charge?.description ?? "",
      amount: charge?.amount,
      discount: charge?.discount || null,
    },
  });
  const onSuccess = async () => {
    await refreshAccounts();
    onSaved();
  };
  const onError = (error: Parameters<typeof isDiscountTooLarge>[0]) =>
    setError(isDiscountTooLarge(error) ? "discount" : "root", { message: toErrorMessage(error) });
  const create = useMutation(orpc.billing.charge.create.mutationOptions({ onSuccess, onError }));
  const update = useMutation(orpc.billing.charge.update.mutationOptions({ onSuccess, onError }));

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(({ discount, ...fields }) => {
        const values = { ...fields, discount: discount ?? 0 };
        return charge ? update.mutate({ ...values, id: charge.id }) : create.mutate({ ...values, studentId });
      })}
    >
      <Column gap="md">
        <FormError>{formState.errors.root?.message}</FormError>
        <TextField control={control} name="description" label={t("fields.description")} autoComplete="off" />
        <MoneyField control={control} name="amount" label={t("fields.amount")} currency={charge?.currency} />
        <MoneyField
          control={control}
          name="discount"
          label={t("fields.discount")}
          description={t("fields.discountHint")}
          currency={charge?.currency}
        />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t("cancel")}</DialogClose>
          <SubmitButton loading={create.isPending || update.isPending}>{t("save")}</SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
