"use client";

import { RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import { DateField } from "@workspace/design-system/components/forms/date-field";
import { RadioGroupField } from "@workspace/design-system/components/forms/radio-group-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Checkbox } from "@workspace/design-system/components/ui/checkbox";
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@workspace/design-system/components/ui/field";
import { Label } from "@workspace/design-system/components/ui/label";
import { useTranslations } from "next-intl";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import type { z } from "zod";
import { CheckboxField } from "@workspace/design-system/components/forms/checkbox-field";
import { Temporal } from "temporal-polyfill";
import { useEffect } from "react";
import {
  type CreateLessonFormType,
  type createLessonFormSchema,
  ISO_WEEKDAYS,
} from "@/module/lesson/schema/create-lesson-form.schema";

type SeriesFieldsProps = {
  form: UseFormReturn<CreateLessonFormType, unknown, z.output<typeof createLessonFormSchema>>;
};

export function SeriesFields({ form: { control, getValues, setValue } }: SeriesFieldsProps) {
  const t = useTranslations("lesson.create");
  const [repeat, endKind] = useWatch({ control, name: ["repeat", "endKind"] });

  useEffect(() => {
    const date = getValues("date");
    if (repeat && date) {
      setValue("isoWeekdays", [Temporal.PlainDate.from(date).dayOfWeek]);
    }
  }, [repeat, getValues, setValue]);

  return (
    <>
      <CheckboxField control={control} name="repeat" label={t("repeat")} />
      {repeat && (
        <>
          <Controller
            control={control}
            name="isoWeekdays"
            render={({ field, fieldState }) => (
              <FieldSet>
                <FieldLegend variant="label">{t("weekdays")}</FieldLegend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ISO_WEEKDAYS.map((weekday) => {
                    const checked = field.value.includes(weekday);
                    const id = `weekday-${weekday}`;
                    return (
                      <Field key={weekday} orientation="horizontal">
                        <Checkbox
                          id={id}
                          checked={checked}
                          onCheckedChange={(isChecked) => {
                            const next = isChecked
                              ? [...field.value, weekday]
                              : field.value.filter((value) => value !== weekday);
                            field.onChange(next);
                          }}
                        />
                        <FieldLabel htmlFor={id}>
                          <Label htmlFor={id}>{t(`weekday.${weekday}`)}</Label>
                        </FieldLabel>
                      </Field>
                    );
                  })}
                </div>
                <FieldError>{fieldState.error?.message}</FieldError>
              </FieldSet>
            )}
          />
          <RadioGroupField
            control={control}
            name="intervalWeeks"
            label={t("interval")}
            options={[
              { value: "1", label: t("intervals.1") },
              { value: "2", label: t("intervals.2") },
            ]}
          />
          <RadioGroupField
            control={control}
            name="endKind"
            label={t("ends")}
            options={[
              { value: RepeatEnd.Never, label: t("end.never") },
              { value: RepeatEnd.Date, label: t("end.date") },
              { value: RepeatEnd.Count, label: t("end.count") },
            ]}
          />
          {endKind === RepeatEnd.Date && <DateField control={control} name="endDate" label={t("endDate")} />}
          {endKind === RepeatEnd.Count && (
            <TextField
              control={control}
              name="endCount"
              label={t("endCount")}
              type="number"
              inputMode="numeric"
              min={1}
            />
          )}
        </>
      )}
    </>
  );
}
