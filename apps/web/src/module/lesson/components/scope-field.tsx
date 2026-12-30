import { ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import type { LessonDtoType } from "@workspace/contract/lesson/lesson.schema";
import { RadioGroupField } from "@workspace/design-system/components/forms/radio-group-field";
import { useTranslations } from "next-intl";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

type ScopeFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  lesson: LessonDtoType;
};

export function ScopeField<TFieldValues extends FieldValues>({
  lesson: { seriesId, startsAt },
  ...field
}: ScopeFieldProps<TFieldValues>) {
  const t = useTranslations("lesson.edit.scopes");

  if (seriesId === null || startsAt <= new Date()) {
    return null;
  }
  return (
    <RadioGroupField {...field} options={Object.values(ChangeScope).map((value) => ({ value, label: t(value) }))} />
  );
}
