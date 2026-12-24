import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@workspace/design-system/components/ui/field";
import { Label } from "@workspace/design-system/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@workspace/design-system/components/ui/radio-group";
import { useFieldIds } from "@workspace/design-system/hooks/use-field-ids";
import { cn } from "@workspace/design-system/lib/utils";
import type { ReactNode } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Controller } from "react-hook-form";

type RadioGroupFieldOptionType = {
  value: string;
  label: ReactNode;
  disabled?: boolean;
};

type RadioGroupFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  description?: string;
  options: RadioGroupFieldOptionType[];
  orientation?: "vertical" | "horizontal";
  disabled?: boolean;
};

export function RadioGroupField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  options,
  orientation = "vertical",
  disabled,
}: RadioGroupFieldProps<TFieldValues>) {
  const { id, labelId, descriptionId, errorId, getAriaProps } = useFieldIds(description);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <FieldSet data-invalid={fieldState.invalid}>
          <FieldLegend id={labelId} variant="label">
            {label}
          </FieldLegend>
          {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
          <RadioGroup
            name={field.name}
            value={field.value ?? null}
            onValueChange={field.onChange}
            disabled={disabled}
            aria-labelledby={labelId}
            {...getAriaProps(fieldState.invalid)}
            className={cn(orientation === "horizontal" && "flex flex-row gap-4")}
          >
            {options.map((option) => {
              const optionId = `${id}-${option.value}`;

              return (
                <Label key={option.value} htmlFor={optionId}>
                  <RadioGroupItem
                    id={optionId}
                    value={option.value}
                    disabled={option.disabled}
                    aria-invalid={fieldState.invalid}
                  />
                  {option.label}
                </Label>
              );
            })}
          </RadioGroup>
          {fieldState.invalid && <FieldError id={errorId}>{fieldState.error?.message}</FieldError>}
        </FieldSet>
      )}
    />
  );
}
