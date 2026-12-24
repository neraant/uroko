import { Row } from "@workspace/design-system/components/layout/row";
import { Field, FieldDescription, FieldError, FieldLabel } from "@workspace/design-system/components/ui/field";
import { Slider } from "@workspace/design-system/components/ui/slider";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFieldIds } from "@workspace/design-system/hooks/use-field-ids";
import type { ComponentProps } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Controller } from "react-hook-form";

type SliderFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  description?: string;
} & Omit<ComponentProps<typeof Slider>, "name" | "value" | "defaultValue" | "onValueChange" | "onValueCommitted">;

export function SliderField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  min = 0,
  max = 100,
  ...sliderProps
}: SliderFieldProps<TFieldValues>) {
  const { labelId, descriptionId, errorId, getAriaProps } = useFieldIds(description);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const value = typeof field.value === "number" ? field.value : min;

        return (
          <Field data-invalid={fieldState.invalid}>
            <Row justify="between" className="w-full">
              <FieldLabel id={labelId}>{label}</FieldLabel>
              <Typography variant="text-sm" color="muted">
                {value}
              </Typography>
            </Row>
            <Slider
              {...sliderProps}
              aria-labelledby={labelId}
              name={field.name}
              min={min}
              max={max}
              value={value}
              onValueChange={field.onChange}
              onValueCommitted={field.onBlur}
              {...getAriaProps(fieldState.invalid)}
            />
            {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
            {fieldState.invalid && <FieldError id={errorId}>{fieldState.error?.message}</FieldError>}
          </Field>
        );
      }}
    />
  );
}
