"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { GroupDtoType, GroupMemberDtoType } from "@workspace/contract/group/group.schema";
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
} from "@workspace/design-system/components/ui/dialog";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { type MemberPriceFormType, memberPriceFormSchema } from "@/module/group/schema/group-form.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { formatMoney } from "@workspace/contract/shared/money.format";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type MemberPriceFormProps = {
  group: GroupDtoType;
  member: GroupMemberDtoType;
  onClose: () => void;
};

type MemberPriceDialogProps = MemberPriceFormProps & {
  isOpen: boolean;
};

export function MemberPriceDialog({ isOpen, ...props }: MemberPriceDialogProps) {
  const t = useTranslations("group.memberPrice");

  return (
    <Dialog open={isOpen} onOpenChange={props.onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title", { name: props.member.name })}</DialogTitle>
        </DialogHeader>
        <MemberPriceForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function MemberPriceForm({ group, member, onClose }: MemberPriceFormProps) {
  const t = useTranslations("group");
  const tValidation = useTranslations("common.validation");
  const locale = useLocale();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const queryClient = useQueryClient();
  const { control, handleSubmit, setError, formState } = useForm<MemberPriceFormType>({
    resolver: zodResolver(memberPriceFormSchema, { error: toIssueText }),
    defaultValues: { lessonPrice: member.personalPrice },
  });
  const { mutate, isPending } = useMutation(
    orpc.group.setMemberPrice.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.group.key() });
        onClose();
      },
      onError: (error) => setError("root", { message: toErrorMessage(error) }),
    }),
  );
  const hasOtherCurrency = member.currency !== group.currency;

  function save({ lessonPrice }: MemberPriceFormType) {
    if (hasOtherCurrency && lessonPrice === null) {
      setError("lessonPrice", { message: tValidation("required") });
      return;
    }
    mutate({ id: group.id, studentId: member.studentId, lessonPrice });
  }

  return (
    <form method="post" noValidate onSubmit={handleSubmit(save)}>
      <Column gap="lg">
        <FormError>{formState.errors.root?.message}</FormError>
        <MoneyField
          control={control}
          name="lessonPrice"
          label={t("memberPrice.label")}
          description={
            hasOtherCurrency
              ? t("form.otherCurrency")
              : t("memberPrice.hint", { price: formatMoney(group.lessonPrice, group.currency, locale) })
          }
          currency={member.currency}
        />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t("form.cancel")}</DialogClose>
          <SubmitButton loading={isPending}>{t("memberPrice.submit")}</SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
