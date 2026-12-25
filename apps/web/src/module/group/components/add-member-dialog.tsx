"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { isDefinedError } from "@orpc/client";
import type { GroupDtoType } from "@workspace/contract/group/group.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { ComboboxField } from "@workspace/design-system/components/forms/combobox-field";
import { MoneyField } from "@workspace/design-system/components/forms/money-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/design-system/components/ui/dialog";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { UserPlusIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { type AddMemberFormType, addMemberFormSchema } from "@/module/group/schema/group-form.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { formatMoney } from "@workspace/contract/shared/money.format";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type AddMemberProps = {
  group: GroupDtoType;
};

export function AddMemberDialog({ group }: AddMemberProps) {
  const t = useTranslations("group.addMember");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button />}>
        <UserPlusIcon />
        {t("open")}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <Suspense fallback={<Skeleton className="h-32 w-full" />}>
          <AddMemberForm group={group} onAdded={() => setIsOpen(false)} />
        </Suspense>
      </DialogContent>
    </Dialog>
  );
}

function AddMemberForm({ group, onAdded }: AddMemberProps & { onAdded: () => void }) {
  const t = useTranslations("group");
  const tValidation = useTranslations("common.validation");
  const locale = useLocale();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(orpc.student.options.queryOptions());
  const { control, handleSubmit, setError, formState } = useForm<AddMemberFormType>({
    resolver: zodResolver(addMemberFormSchema, { error: toIssueText }),
    defaultValues: { lessonPrice: null },
  });
  const studentId = useWatch({ control, name: "studentId" });
  const { mutate, isPending } = useMutation(
    orpc.group.addMember.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.group.key() });
        onAdded();
      },
      onError: (error) => {
        const isCallFull = isDefinedError(error) && error.data.code === LessonErrorCode.GroupTooLarge;
        setError("root", { message: isCallFull ? t("addMember.callFull") : toErrorMessage(error) });
      },
    }),
  );

  const memberIds = new Set(group.members.map((member) => member.studentId));
  const students = data.filter(({ id }) => !memberIds.has(id));
  const student = students.find(({ id }) => id === studentId);
  const hasOtherCurrency = student !== undefined && student.currency !== group.currency;

  function add(values: AddMemberFormType) {
    if (hasOtherCurrency && values.lessonPrice === null) {
      setError("lessonPrice", { message: tValidation("required") });
      return;
    }
    mutate({ id: group.id, ...values });
  }

  return (
    <form method="post" noValidate onSubmit={handleSubmit(add)}>
      <Column gap="lg">
        <FormError>{formState.errors.root?.message}</FormError>
        <ComboboxField
          control={control}
          name="studentId"
          label={t("addMember.student")}
          placeholder={t("form.studentsPlaceholder")}
          emptyText={students.length === 0 ? t("form.noStudents") : undefined}
          options={students.map(({ id, name }) => ({ value: id, label: name }))}
        />
        <MoneyField
          control={control}
          name="lessonPrice"
          label={t("memberPrice.label")}
          description={
            hasOtherCurrency
              ? t("form.otherCurrency")
              : t("memberPrice.hint", { price: formatMoney(group.lessonPrice, group.currency, locale) })
          }
          currency={student?.currency ?? group.currency}
        />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t("form.cancel")}</DialogClose>
          <SubmitButton loading={isPending}>{t("addMember.submit")}</SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
