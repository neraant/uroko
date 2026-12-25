"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { type UpdateProfileInputType, updateProfileInputSchema } from "@workspace/contract/profile/profile.schema";
import { Locale } from "@workspace/contract/shared/locale.schema";
import { ComboboxField } from "@workspace/design-system/components/forms/combobox-field";
import { SelectField } from "@workspace/design-system/components/forms/select-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { use, useMemo } from "react";
import { browser } from "react-dom";
import { useForm } from "react-hook-form";
import { detectTimeZone, getTimeZoneOptions } from "@/module/profile/utils/time-zone";
import { useSavedValues } from "@/module/profile/utils/use-saved-values";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { LANGUAGE_NAMES } from "@/shared/i18n/language-names.const";
import { changeLocale } from "@/shared/i18n/locale.action";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

const LANGUAGE_OPTIONS = Object.values(Locale).map((locale) => ({ value: locale, label: LANGUAGE_NAMES[locale] }));

export function ProfileForm() {
  use(browser());
  const t = useTranslations("profile");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const { data: profile } = useSuspenseQuery(orpc.profile.get.queryOptions());
  const timeZones = useMemo(() => getTimeZoneOptions(locale, profile.timeZone), [locale, profile.timeZone]);
  const saved = {
    name: profile.name,
    locale: profile.locale ?? locale,
    timeZone: profile.timeZone ?? detectTimeZone() ?? "UTC",
  };
  const { control, getValues, setValue, handleSubmit, setError, formState } = useForm<Required<UpdateProfileInputType>>(
    {
      resolver: zodResolver(updateProfileInputSchema.required(), { error: toIssueText }),
      defaultValues: saved,
    },
  );
  useSavedValues({ getValues, setValue }, saved);
  const { mutate, isPending } = useMutation(
    orpc.profile.update.mutationOptions({
      onSuccess: async (updated) => {
        queryClient.setQueryData(orpc.profile.get.queryKey(), updated);
        if (updated.locale && updated.locale !== locale) {
          // The profile already has the language, the cookie only keeps it after signing out.
          await changeLocale(updated.locale).catch(() => undefined);
        } else {
          toast.add({ title: t("saved"), type: "success" });
        }
        router.refresh();
      },
      onError: (error) => setError("root", { message: toErrorMessage(error) }),
    }),
  );

  function save(values: typeof saved) {
    mutate({
      name: values.name === profile.name ? undefined : values.name,
      locale: values.locale === profile.locale ? undefined : values.locale,
      timeZone: values.timeZone === profile.timeZone ? undefined : values.timeZone,
    });
  }

  return (
    <Card className="max-w-xl">
      <form method="post" noValidate onSubmit={handleSubmit(save)}>
        <Column gap="md">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="name" label={t("fields.name")} autoComplete="name" />
          <SelectField control={control} name="locale" label={t("fields.language")} options={LANGUAGE_OPTIONS} />
          <ComboboxField
            control={control}
            name="timeZone"
            label={t("fields.timeZone")}
            description={t("hints.timeZone")}
            options={timeZones}
          />
          <SubmitButton loading={isPending} className="self-start">
            {t("save")}
          </SubmitButton>
        </Column>
      </form>
    </Card>
  );
}

function ProfileFormSkeleton() {
  return (
    <Card className="max-w-xl" gap="md" aria-hidden>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-10 w-28" />
    </Card>
  );
}

ProfileForm.Skeleton = ProfileFormSkeleton;
