"use client";

import type { BillingPeriodType } from "@workspace/contract/billing/overview.schema";
import { EARLIEST_PAYMENT_DATE } from "@workspace/contract/billing/payment.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { DatePicker } from "@workspace/design-system/components/ui/date-picker";
import { Label } from "@workspace/design-system/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/design-system/components/ui/select";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { getPresetPeriod, PeriodPreset, type PeriodPresetType } from "@/module/billing/utils/billing-period";

type PeriodPickerProps = {
  value: BillingPeriodType;
  today: string;
  onChange: (value: BillingPeriodType) => void;
};

export function PeriodPicker({ value, today, onChange }: PeriodPickerProps) {
  const t = useTranslations("billing.period");
  const id = useId();
  const [preset, setPreset] = useState<PeriodPresetType>(PeriodPreset.ThisMonth);
  const items = Object.values(PeriodPreset).map((option) => ({ value: option, label: t(`presets.${option}`) }));

  function choosePreset(nextPreset: PeriodPresetType) {
    setPreset(nextPreset);
    if (nextPreset !== PeriodPreset.Custom) {
      onChange(getPresetPeriod(nextPreset, today));
    }
  }

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Column gap="xs">
        <Label htmlFor={`${id}-preset`}>{t("label")}</Label>
        <Select items={items} value={preset} onValueChange={(option) => option && choosePreset(option)}>
          <SelectTrigger id={`${id}-preset`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Column>
      {preset === PeriodPreset.Custom && (
        <>
          <Column gap="xs">
            <Label htmlFor={`${id}-from`}>{t("from")}</Label>
            <DatePicker
              id={`${id}-from`}
              value={value.from}
              min={EARLIEST_PAYMENT_DATE}
              max={value.to}
              today={today}
              withYearSelect
              onValueChange={(from) => from && onChange({ ...value, from })}
            />
          </Column>
          <Column gap="xs">
            <Label htmlFor={`${id}-to`}>{t("to")}</Label>
            <DatePicker
              id={`${id}-to`}
              value={value.to}
              min={value.from}
              today={today}
              withYearSelect
              onValueChange={(to) => to && onChange({ ...value, to })}
            />
          </Column>
        </>
      )}
    </div>
  );
}
