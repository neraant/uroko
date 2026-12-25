"use client";

import { Combobox } from "@workspace/design-system/components/ui/combobox";
import { Field, FieldError, FieldLabel } from "@workspace/design-system/components/ui/field";
import { useFieldIds } from "@workspace/design-system/hooks/use-field-ids";
import { useTranslations } from "next-intl";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";
import { type AudienceOptionType, useAudienceOptions } from "@/shared/audience/use-audience-options";

type AudienceFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  onSelect?: (option: AudienceOptionType | null) => void;
};

/** Chooses a student or a whole group. The value is the key that `parseAudienceKey` reads. */
export function AudienceField<TFieldValues extends FieldValues>({
  control,
  name,
  onSelect,
}: AudienceFieldProps<TFieldValues>) {
  const t = useTranslations("common.audience");
  const options = useAudienceOptions();
  const { id, errorId, getAriaProps } = useFieldIds();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { value, onChange, ...field }, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{t("label")}</FieldLabel>
          <Combobox
            {...field}
            id={id}
            options={options}
            value={value ?? null}
            placeholder={t("placeholder")}
            onValueChange={(nextValue) => {
              onChange(nextValue);
              onSelect?.(options.find((option) => option.value === nextValue) ?? null);
            }}
            {...getAriaProps(fieldState.invalid)}
          />
          {fieldState.invalid && <FieldError id={errorId}>{fieldState.error?.message}</FieldError>}
        </Field>
      )}
    />
  );
}
