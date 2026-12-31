import { TextField } from "@workspace/design-system/components/forms/text-field";
import { useTranslations } from "next-intl";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

type MeetUrlFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
};

export function MeetUrlField<TFieldValues extends FieldValues>(field: MeetUrlFieldProps<TFieldValues>) {
  const t = useTranslations("lesson.create");

  return (
    <TextField
      {...field}
      label={t("meetUrl")}
      description={t("meetUrlHint")}
      type="url"
      inputMode="url"
      placeholder="https://meet.google.com/abc-defg-hij"
    />
  );
}
