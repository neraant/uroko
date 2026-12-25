"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { CreateStudentInputType } from "@workspace/contract/student/student.schema";
import { SelectField } from "@workspace/design-system/components/forms/select-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { Button } from "@workspace/design-system/components/ui/button";
import { DialogClose, DialogFooter } from "@workspace/design-system/components/ui/dialog";
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from "@workspace/design-system/components/ui/field";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { type StudentFormType, studentFormSchema } from "@/module/student/schema/student-form.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { MoneyField } from "@workspace/design-system/components/forms/money-field";
import { useIssueText } from "@/shared/i18n/use-issue-text";

type StudentFormProps = {
  defaultValues: StudentFormType;
  submitLabel: string;
  onSubmit: (values: CreateStudentInputType) => Promise<unknown>;
};

export function StudentForm({ defaultValues, submitLabel, onSubmit }: StudentFormProps) {
  const t = useTranslations("student.form");
  const locale = useLocale();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const { control, handleSubmit, setError, formState } = useForm<StudentFormType>({
    resolver: zodResolver(studentFormSchema, { error: toIssueText }, { raw: true }),
    defaultValues,
  });
  const currencyNames = new Intl.DisplayNames(locale, { type: "currency" });

  async function submit(values: StudentFormType) {
    try {
      await onSubmit(studentFormSchema.parse(values));
    } catch (error) {
      setError("root", { message: toErrorMessage(error) });
    }
  }

  return (
    <form method="post" noValidate onSubmit={handleSubmit(submit)}>
      <FieldGroup>
        <FormError>{formState.errors.root?.message}</FormError>
        <TextField control={control} name="name" label={t("name")} autoComplete="off" autoFocus />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField control={control} name="subject" label={t("subject")} autoComplete="off" />
          <TextField control={control} name="level" label={t("level")} autoComplete="off" />
          <MoneyField control={control} name="lessonPrice" label={t("lessonPrice")} />
          <SelectField
            control={control}
            name="currency"
            label={t("currency")}
            options={currencySchema.options.map((code) => ({
              value: code,
              label: `${code}, ${currencyNames.of(code) ?? code}`,
            }))}
          />
        </div>
        <TextareaField control={control} name="goal" label={t("goal")} rows={2} />
        <FieldSet>
          <FieldLegend>{t("contacts")}</FieldLegend>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField control={control} name="email" label={t("email")} type="email" autoComplete="off" />
            <TextField control={control} name="phone" label={t("phone")} type="tel" autoComplete="off" />
          </div>
        </FieldSet>
        <FieldSet>
          <FieldLegend>{t("payer")}</FieldLegend>
          <FieldDescription>{t("payerDescription")}</FieldDescription>
          <TextField control={control} name="payerName" label={t("payerName")} autoComplete="off" />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField control={control} name="payerEmail" label={t("payerEmail")} type="email" autoComplete="off" />
            <TextField control={control} name="payerPhone" label={t("payerPhone")} type="tel" autoComplete="off" />
          </div>
        </FieldSet>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={formState.isSubmitting} />}>
            {t("cancel")}
          </DialogClose>
          <SubmitButton loading={formState.isSubmitting}>{submitLabel}</SubmitButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}
