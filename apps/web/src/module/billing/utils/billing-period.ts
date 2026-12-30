import type { BillingPeriodType } from "@workspace/contract/billing/overview.schema";
import { Temporal } from "temporal-polyfill";

export const PeriodPreset = {
  ThisMonth: "this_month",
  LastMonth: "last_month",
  ThisYear: "this_year",
  Custom: "custom",
} as const;
export type PeriodPresetType = (typeof PeriodPreset)[keyof typeof PeriodPreset];

export function getPresetPeriod(
  preset: Exclude<PeriodPresetType, typeof PeriodPreset.Custom>,
  today: string,
): BillingPeriodType {
  const date = Temporal.PlainDate.from(today);
  switch (preset) {
    case PeriodPreset.ThisMonth:
      return toMonth(date);
    case PeriodPreset.LastMonth:
      return toMonth(date.subtract({ months: 1 }));
    case PeriodPreset.ThisYear:
      return {
        from: date.with({ month: 1, day: 1 }).toString(),
        to: date.with({ month: 12, day: 31 }).toString(),
      };
  }
}

const toMonth = (date: Temporal.PlainDate): BillingPeriodType => ({
  from: date.with({ day: 1 }).toString(),
  to: date.with({ day: date.daysInMonth }).toString(),
});
