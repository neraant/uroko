import { Field, FieldDescription, FieldError, FieldLabel } from "@workspace/design-system/components/ui/field";
import { TimePicker } from "@workspace/design-system/components/ui/time-picker";
import { useFieldIds } from "@workspace/design-system/hooks/use-field-ids";
import type { ComponentProps } from "react";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";

type TimeFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  description?: string;
} & Omit<ComponentProps<typeof TimePicker>, "name" | "value" | "onValueChange">;

export function TimeField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  ...pickerProps
}: TimeFieldProps<TFieldValues>) {
  const { id, descriptionId, errorId, getAriaProps } = useFieldIds(description);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { value, onChange, ...field }, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <TimePicker
            {...field}
            {...pickerProps}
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
