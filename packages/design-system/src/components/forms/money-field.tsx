import { Field, FieldDescription, FieldError, FieldLabel } from "@workspace/design-system/components/ui/field";
import { MoneyInput } from "@workspace/design-system/components/ui/money-input";
import { useFieldIds } from "@workspace/design-system/hooks/use-field-ids";
import type { ComponentProps } from "react";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";

type MoneyFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  description?: string;
} & Omit<ComponentProps<typeof MoneyInput>, "name" | "value" | "onValueChange">;

export function MoneyField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  ...inputProps
}: MoneyFieldProps<TFieldValues>) {
  const { id, descriptionId, errorId, getAriaProps } = useFieldIds(description);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { value, onChange, ...field }, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <MoneyInput
            {...field}
            {...inputProps}
            id={id}
            value={value ?? null}
            onValueChange={onChange}
            {...getAriaProps(fieldState.invalid)}
          />
          {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError id={errorId}>{fieldState.error?.message}</FieldError>}
        </Field>
      )}
    />
  );
}
