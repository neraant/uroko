"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { LESSON_DURATION_MINUTES } from "@workspace/contract/profile/profile.schema";
import { currencySchema } from "@workspace/contract/shared/currency.schema";
import { MoneyField } from "@workspace/design-system/components/forms/money-field";
import { SelectField } from "@workspace/design-system/components/forms/select-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useLocale, useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { useForm, useWatch } from "react-hook-form";
import { type TeachingFormType, teachingFormSchema } from "@/module/profile/schema/teaching-form.schema";
import { useSavedValues } from "@/module/profile/utils/use-saved-values";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

export function TeachingForm() {
  use(browser());
  const t = useTranslations("profile");
  const currencyNames = new Intl.DisplayNames(useLocale(), { type: "currency" });
  const queryClient = useQueryClient();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const { data: settings } = useSuspenseQuery(orpc.profile.getTeachingSettings.queryOptions());
  const saved: TeachingFormType = {
    currency: settings.currency as TeachingFormType["currency"],
    lessonDurationMinutes: String(settings.lessonDurationMinutes),
    lessonPrice: settings.lessonPrice,
  };
  const { control, getValues, setValue, handleSubmit, setError, formState } = useForm<TeachingFormType>({
    resolver: zodResolver(teachingFormSchema, { error: toIssueText }),
    defaultValues: saved,
  });
  useSavedValues({ getValues, setValue }, saved);
  const currency = useWatch({ control, name: "currency" });
  const { mutate, isPending } = useMutation(
    orpc.profile.updateTeachingSettings.mutationOptions({
      onSuccess: (updated) => {
        queryClient.setQueryData(orpc.profile.getTeachingSettings.queryKey(), updated);
        toast.add({ title: t("saved"), type: "success" });
      },
      onError: (error) => setError("root", { message: toErrorMessage(error) }),
    }),
  );

  return (
    <Card className="max-w-xl">
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit((values) =>
          mutate({ ...values, lessonDurationMinutes: Number(values.lessonDurationMinutes) }),
        )}
      >
        <Column gap="md">
          <Typography variant="text-sm" color="muted">
            {t("hints.teaching")}
          </Typography>
          <FormError>{formState.errors.root?.message}</FormError>
          <SelectField
            control={control}
            name="currency"
            label={t("fields.currency")}
            placeholder={t("placeholders.currency")}
            options={currencySchema.options.map((code) => ({
              value: code,
              label: `${code}, ${currencyNames.of(code) ?? code}`,
            }))}
          />
          <TextField
            control={control}
            name="lessonDurationMinutes"
            label={t("fields.lessonDuration")}
            description={t("hints.lessonDuration", LESSON_DURATION_MINUTES)}
            inputMode="numeric"
            autoComplete="off"
          />
          <MoneyField
            control={control}
            name="lessonPrice"
            label={t("fields.lessonPrice")}
            description={t("hints.lessonPrice")}
            currency={currency}
          />
          <SubmitButton loading={isPending} className="self-start">
            {t("save")}
          </SubmitButton>
        </Column>
      </form>
    </Card>
  );
}

function TeachingFormSkeleton() {
  return (
    <Card className="max-w-xl" gap="md" aria-hidden>
      <Skeleton className="h-5 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-10 w-28" />
    </Card>
  );
}

TeachingForm.Skeleton = TeachingFormSkeleton;
