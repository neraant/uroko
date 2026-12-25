"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import {
  type PaymentDtoType,
  PaymentMethod,
  type RecordPaymentFormType,
  type RecordPaymentInputType,
  recordPaymentInputSchema,
} from "@workspace/contract/billing/payment.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { DateField } from "@workspace/design-system/components/forms/date-field";
import { MoneyField } from "@workspace/design-system/components/forms/money-field";
import { SelectField } from "@workspace/design-system/components/forms/select-field";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { DialogFooter } from "@workspace/design-system/components/ui/dialog";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { toDateValue } from "@workspace/design-system/lib/date";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { useRefreshAccounts } from "@/module/billing/utils/use-refresh-accounts";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type PaymentFormProps = {
  onClose: () => void;
  studentId: string;
  currency: CurrencyType;
  payment?: PaymentDtoType;
};

export function PaymentForm({ onClose, studentId, currency, payment }: PaymentFormProps) {
  const t = useTranslations("billing.payment");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const refreshAccounts = useRefreshAccounts();
  const today = toDateValue(new Date());
  const { control, handleSubmit, setError, formState } = useForm<
    RecordPaymentFormType,
    unknown,
    RecordPaymentInputType
  >({
    resolver: zodResolver(recordPaymentInputSchema, { error: toIssueText }),
    defaultValues: {
      studentId,
      amount: payment?.amount,
      paidOn: payment?.paidOn ?? today,
      method: payment?.method ?? PaymentMethod.Transfer,
      comment: payment?.comment ?? "",
    },
  });
  const settled = {
    onSuccess: async () => {
      await refreshAccounts();
      onClose();
    },
    onError: (error: unknown) => setError("root", { message: toErrorMessage(error) }),
  };
  const record = useMutation(orpc.billing.recordPayment.mutationOptions(settled));
  const update = useMutation(orpc.billing.updatePayment.mutationOptions(settled));
  const isPending = record.isPending || update.isPending;

  function save({ studentId: _studentId, ...values }: RecordPaymentInputType) {
    if (payment) {
      update.mutate({ id: payment.id, ...values });
    } else {
      record.mutate({ studentId, ...values });
    }
  }

  return (
    <form method="post" noValidate onSubmit={handleSubmit(save)}>
      <Column gap="lg">
        <FormError>{formState.errors.root?.message}</FormError>
        <MoneyField control={control} name="amount" label={t("fields.amount")} currency={currency} autoFocus />
        <DateField control={control} name="paidOn" label={t("fields.paidOn")} max={today} withYearSelect />
        <SelectField
          control={control}
          name="method"
          label={t("fields.method")}
          options={Object.values(PaymentMethod).map((method) => ({ value: method, label: t(`methods.${method}`) }))}
        />
        <TextareaField
          control={control}
          name="comment"
          label={t("fields.comment")}
          description={t("fields.commentHint")}
        />
        <DialogFooter>
          <Button variant="outline" disabled={isPending} onClick={onClose}>
            {t("cancel")}
          </Button>
          <SubmitButton loading={isPending}>{t("save")}</SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
