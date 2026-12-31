"use client";

import { LessonFormat } from "@workspace/contract/lesson/lesson.schema";
import { DateField } from "@workspace/design-system/components/forms/date-field";
import { MoneyField } from "@workspace/design-system/components/forms/money-field";
import { RadioGroupField } from "@workspace/design-system/components/forms/radio-group-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { TimeField } from "@workspace/design-system/components/forms/time-field";
import { useTimeZone, useTranslations } from "next-intl";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { MeetUrlField } from "@/module/lesson/components/meet-url-field";
import { OverlapWarning } from "@/module/lesson/components/overlap-warning";
import type { CreateLessonFormType, createLessonFormSchema } from "@/module/lesson/schema/create-lesson-form.schema";
import { useDefaultPrice } from "@/module/lesson/utils/use-default-price";
import { AudienceField } from "@/shared/audience/audience-field";
import { parseAudienceKey } from "@/shared/audience/audience.key";
import { useAudienceOptions } from "@/shared/audience/use-audience-options";
import { toMoment } from "@/shared/format/zoned-time.format";
import type { z } from "zod";

type LessonFieldsProps = {
  form: UseFormReturn<CreateLessonFormType, unknown, z.output<typeof createLessonFormSchema>>;
};

export function LessonFields({ form: { control, setValue } }: LessonFieldsProps) {
  const t = useTranslations("lesson.create");
  const timeZone = useTimeZone() ?? "UTC";
  const options = useAudienceOptions();
  const getDefaultPrice = useDefaultPrice();
  const [audience, date, time, durationMinutes, place] = useWatch({
    control,
    name: ["audience", "date", "time", "durationMinutes", "format"],
  });
  const selected = options.find(({ value }) => value === audience);
  const isGroup = Boolean(audience && parseAudienceKey(audience).groupId);

  return (
    <>
      <AudienceField
        control={control}
        name="audience"
        onSelect={(option) => setValue("price", getDefaultPrice(option))}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <DateField control={control} name="date" label={t("date")} />
        <TimeField control={control} name="time" label={t("time")} description={timeZone} />
        <TextField
          control={control}
          name="durationMinutes"
          label={t("duration")}
          type="number"
          inputMode="numeric"
          min={5}
          step={5}
        />
      </div>
      <OverlapWarning
        startsAt={date && time ? toMoment({ date, time }, timeZone) : null}
        durationMinutes={durationMinutes}
      />
      <MoneyField
        control={control}
        name="price"
        label={isGroup ? t("pricePerStudent") : t("price")}
        currency={selected?.currency}
        description={isGroup ? t("personalPrices") : undefined}
      />
      <RadioGroupField
        control={control}
        name="format"
        label={t("format")}
        options={Object.values(LessonFormat).map((value) => ({ value, label: t(`formats.${value}`) }))}
      />
      {place === LessonFormat.Meet && <MeetUrlField control={control} name="meetUrl" />}
    </>
  );
}
