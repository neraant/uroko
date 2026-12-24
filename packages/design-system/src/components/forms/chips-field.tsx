import { useLabels } from "@workspace/design-system/components/layout/labels-provider";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLegend,
  FieldSet,
} from "@workspace/design-system/components/ui/field";
import { Input } from "@workspace/design-system/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/design-system/components/ui/select";
import { useFieldIds } from "@workspace/design-system/hooks/use-field-ids";
import { PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { type Control, type FieldPath, type FieldValues, useController } from "react-hook-form";

const isSameChip = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

type ChipsFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  description?: string;
  suggestions: string[];
  addPlaceholder?: string;
  selectPlaceholder?: string;
};

export function ChipsField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  suggestions,
  addPlaceholder,
  selectPlaceholder,
}: ChipsFieldProps<TFieldValues>) {
  const {
    field: { value: fieldValue, onChange, onBlur, ref },
    fieldState,
  } = useController({ control, name });
  const { descriptionId, errorId, getAriaProps } = useFieldIds(description);
  const { labels } = useLabels();
  const addLabel = addPlaceholder ?? labels.addYourOwn;
  const selectLabel = selectPlaceholder ?? labels.selectFromList;
  const [draft, setDraft] = useState("");

  const selected: string[] = fieldValue ?? [];
  const options = suggestions.filter((suggestion) => !selected.some((chip) => isSameChip(chip, suggestion)));

  const add = (value: string) => {
    const chip = value.trim();
    if (chip && !selected.some((item) => isSameChip(item, chip))) {
      onChange([...selected, chip]);
    }
  };

  const addDraft = () => {
    add(draft);
    setDraft("");
  };

  return (
    <FieldSet data-invalid={fieldState.invalid}>
      <FieldLegend variant="label">{label}</FieldLegend>
      {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
      <Field data-invalid={fieldState.invalid}>
        <Select value={null} onValueChange={(value: string | null) => add(value ?? "")} disabled={options.length === 0}>
          <SelectTrigger aria-label={selectLabel} {...getAriaProps(fieldState.invalid)} className="w-full">
            <SelectValue placeholder={options.length === 0 ? labels.noMoreOptions : selectLabel} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Row gap="sm" wrap={false}>
        <Input
          ref={ref}
          aria-label={addLabel}
          value={draft}
          placeholder={addLabel}
          {...getAriaProps(fieldState.invalid)}
          onBlur={onBlur}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addDraft();
            }
          }}
        />
        <Button variant="secondary" size="icon" aria-label={labels.addItem} onClick={addDraft}>
          <PlusIcon />
        </Button>
      </Row>
      {selected.length > 0 && (
        <Row gap="sm">
          {selected.map((chip) => (
            <Button
              key={chip}
              size="sm"
              variant="secondary"
              aria-label={labels.removeItem.replace("{name}", () => chip)}
              onClick={() => onChange(selected.filter((item) => item !== chip))}
            >
              {chip}
              <XIcon />
            </Button>
          ))}
        </Row>
      )}
      {fieldState.invalid && <FieldError id={errorId}>{fieldState.error?.message}</FieldError>}
    </FieldSet>
  );
}
