import { Field, FieldDescription, FieldError, FieldLabel } from "@workspace/design-system/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/design-system/components/ui/select";
import { useFieldIds } from "@workspace/design-system/hooks/use-field-ids";
import type { ReactNode } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Controller } from "react-hook-form";

type SelectFieldOptionType = {
  value: string;
  label: ReactNode;
  disabled?: boolean;
};

type SelectFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  description?: string;
  placeholder?: string;
  options: SelectFieldOptionType[];
  disabled?: boolean;
};

export function SelectField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  placeholder,
  options,
  disabled,
}: SelectFieldProps<TFieldValues>) {
  const { id, descriptionId, errorId, getAriaProps } = useFieldIds(description);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <Select
            items={options}
            name={field.name}
            value={field.value ?? null}
            onValueChange={field.onChange}
            disabled={disabled}
          >
            <SelectTrigger id={id} onBlur={field.onBlur} {...getAriaProps(fieldState.invalid)} className="w-full">
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError id={errorId}>{fieldState.error?.message}</FieldError>}
        </Field>
      )}
    />
  );
}
