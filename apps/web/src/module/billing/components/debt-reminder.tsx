"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type DebtType, ReminderState } from "@workspace/contract/billing/overview.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type DebtReminderProps = {
  debt: DebtType;
};

export function DebtReminder({ debt: { studentId, studentName, reminder } }: DebtReminderProps) {
  const t = useTranslations("billing.debts");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation(
    orpc.billing.remindDebtor.mutationOptions({
      onSettled: () => queryClient.invalidateQueries({ queryKey: orpc.billing.listDebts.key() }),
    }),
  );

  return (
    <Column gap="xs" role="status">
      {reminder === ReminderState.Available ? (
        <SubmitButton
          type="button"
          variant="outline"
          size="sm"
          loading={isPending}
          aria-label={t("remindName", { name: studentName })}
          onClick={() => mutate({ studentId })}
        >
          {t("remind")}
        </SubmitButton>
      ) : (
        <Typography variant="text-sm" color="muted">
          {t(reminder === ReminderState.SentToday ? "sentToday" : "noAccount")}
        </Typography>
      )}
      {error && <FormError>{toErrorMessage(error)}</FormError>}
    </Column>
  );
}
