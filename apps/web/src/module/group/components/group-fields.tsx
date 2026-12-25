"use client";

import { currencySchema } from "@workspace/contract/shared/currency.schema";
import { MoneyField } from "@workspace/design-system/components/forms/money-field";
import { SelectField } from "@workspace/design-system/components/forms/select-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { useLocale, useTranslations } from "next-intl";
import { useFormContext, useWatch } from "react-hook-form";
import type { GroupFormType } from "@/module/group/schema/group-form.schema";

export function GroupFields() {
  const t = useTranslations("group.form");
  const { control } = useFormContext<GroupFormType>();
  const currency = useWatch({ control, name: "currency" });
  const names = new Intl.DisplayNames(useLocale(), { type: "currency" });

  return (
    <>
      <TextField control={control} name="name" label={t("name")} autoComplete="off" />
      <TextField
        control={control}
        name="subject"
        label={t("subject")}
        description={t("subjectHint")}
        autoComplete="off"
      />
      <SelectField
        control={control}
        name="currency"
        label={t("currency")}
        options={currencySchema.options.map((value) => ({ value, label: `${value} · ${names.of(value)}` }))}
      />
      <MoneyField control={control} name="lessonPrice" label={t("lessonPrice")} currency={currency} />
    </>
  );
}
