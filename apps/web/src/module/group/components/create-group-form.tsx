"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useSuspenseQueries } from "@tanstack/react-query";
import { MoneyField } from "@workspace/design-system/components/forms/money-field";
import { MultiComboboxField } from "@workspace/design-system/components/forms/multi-combobox-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { DialogClose, DialogFooter } from "@workspace/design-system/components/ui/dialog";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { GroupFields } from "@/module/group/components/group-fields";
import { type CreateGroupFormType, createGroupFormSchema } from "@/module/group/schema/group-form.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type CreateGroupFormProps = {
  onCreated: () => void;
};

export function CreateGroupForm({ onCreated }: CreateGroupFormProps) {
  const t = useTranslations("group");
  const tValidation = useTranslations("common.validation");
  const router = useRouter();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const queryClient = useQueryClient();
  const [{ data: students }, { data: teaching }] = useSuspenseQueries({
    queries: [orpc.student.options.queryOptions(), orpc.profile.getTeachingSettings.queryOptions()],
  });
  const form = useForm<CreateGroupFormType>({
    resolver: zodResolver(createGroupFormSchema, { error: toIssueText }),
    defaultValues: {
      name: "",
      subject: "",
      currency: teaching.currency ?? students[0]?.currency ?? "USD",
      studentIds: [],
      personalPrices: {},
    },
  });
  const { control, handleSubmit, setError, formState } = form;
  const [currency, studentIds] = useWatch({ control, name: ["currency", "studentIds"] });
  const { mutate, isPending } = useMutation(
    orpc.group.create.mutationOptions({
      onSuccess: async ({ id }) => {
        await queryClient.invalidateQueries({ queryKey: orpc.group.key() });
        onCreated();
        router.push(`${routes.groups}/${id}`);
      },
      onError: (error) => setError("root", { message: toErrorMessage(error) }),
    }),
  );

  const withOtherCurrency = students.filter(
    (student) => studentIds.includes(student.id) && student.currency !== currency,
  );

  function create({ studentIds: ids, personalPrices, subject, ...fields }: CreateGroupFormType) {
    const priced = new Map(withOtherCurrency.map(({ id }) => [id, personalPrices[id] ?? null]));
    const missing = [...priced].filter(([, price]) => price === null);
    for (const [id] of missing) {
      setError(`personalPrices.${id}`, { message: tValidation("required") });
    }
    if (missing.length === 0) {
      mutate({
        ...fields,
        subject: subject || null,
        members: ids.map((studentId) => ({ studentId, lessonPrice: priced.get(studentId) ?? null })),
      });
    }
  }

  return (
    <FormProvider {...form}>
      <form method="post" noValidate onSubmit={handleSubmit(create)}>
        <Column gap="lg">
          <FormError>{formState.errors.root?.message}</FormError>
          <GroupFields />
          <MultiComboboxField
            control={control}
            name="studentIds"
            label={t("form.students")}
            description={t("form.studentsHint")}
            placeholder={t("form.studentsPlaceholder")}
            emptyText={students.length === 0 ? t("form.noStudents") : undefined}
            options={students.map(({ id, name }) => ({ value: id, label: name }))}
          />
          {withOtherCurrency.map((student) => (
            <MoneyField
              key={student.id}
              control={control}
              name={`personalPrices.${student.id}`}
              label={t("form.personalPriceFor", { name: student.name })}
              description={t("form.otherCurrency")}
              currency={student.currency}
            />
          ))}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t("form.cancel")}</DialogClose>
            <SubmitButton loading={isPending}>{t("create.submit")}</SubmitButton>
          </DialogFooter>
        </Column>
      </form>
    </FormProvider>
  );
}
