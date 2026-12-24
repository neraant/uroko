import { useLabels } from "@workspace/design-system/components/layout/labels-provider";
import { Button } from "@workspace/design-system/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@workspace/design-system/components/ui/field";
import { Input } from "@workspace/design-system/components/ui/input";
import { useFieldIds } from "@workspace/design-system/hooks/use-field-ids";
import { cn } from "@workspace/design-system/lib/utils";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { useState } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Controller } from "react-hook-form";

type PasswordFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  description?: string;
} & Omit<ComponentProps<typeof Input>, "name" | "type">;

export function PasswordField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  className,
  ...inputProps
}: PasswordFieldProps<TFieldValues>) {
  const { id, descriptionId, errorId, getAriaProps } = useFieldIds(description);
  const { labels } = useLabels();
  const [visible, setVisible] = useState(false);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <div className="relative">
            <Input
              {...field}
              {...inputProps}
              id={id}
              type={visible ? "text" : "password"}
              {...getAriaProps(fieldState.invalid)}
              className={cn("pr-10", className)}
            />
            <Button
              onClick={() => setVisible((prev) => !prev)}
              aria-label={visible ? labels.hidePassword : labels.showPassword}
              aria-pressed={visible}
              variant="ghost"
              size="icon"
              className="absolute inset-y-0 right-0 h-full w-10 bg-transparent text-muted-foreground hover:bg-transparent hover:text-foreground focus-visible:text-foreground active:translate-y-0"
            >
              {visible ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
            </Button>
          </div>
          {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError id={errorId}>{fieldState.error?.message}</FieldError>}
        </Field>
      )}
    />
  );
}
