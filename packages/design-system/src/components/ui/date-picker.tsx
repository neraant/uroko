"use client";

import { useLabels } from "@workspace/design-system/components/layout/labels-provider";
import { Button } from "@workspace/design-system/components/ui/button";
import { Calendar } from "@workspace/design-system/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@workspace/design-system/components/ui/popover";
import { formatDate, parseDate, toDateValue } from "@workspace/design-system/lib/date";
import { cn } from "@workspace/design-system/lib/utils";
import { CalendarIcon } from "lucide-react";
import { type ComponentProps, useId, useState } from "react";

const YEARS_AHEAD = 10;

type DatePickerProps = Omit<ComponentProps<"button">, "value" | "onChange" | "children" | "type"> & {
  value: string | null;
  onValueChange: (value: string | null) => void;
  min?: string;
  max?: string;
  today?: string;
  placeholder?: string;
  clearable?: boolean;
  withYearSelect?: boolean;
};

export function DatePicker({
  value,
  onValueChange,
  min,
  max,
  today,
  placeholder,
  clearable = false,
  withYearSelect = false,
  className,
  "aria-describedby": describedBy,
  ...props
}: DatePickerProps) {
  const { labels, locale } = useLabels();
  const valueId = useId();
  const [open, setOpen] = useState(false);
  const selected = value ? parseDate(value) : undefined;
  const minDate = min ? parseDate(min) : undefined;
  const maxDate = max ? parseDate(max) : undefined;

  const currentDate = (today && parseDate(today)) || new Date();
  const lastYear = Math.max(currentDate.getFullYear(), selected?.getFullYear() ?? 0) + YEARS_AHEAD;
  const endMonth = maxDate ?? (withYearSelect ? new Date(lastYear, 11) : undefined);

  function select(nextValue: string | null) {
    onValueChange(nextValue);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        data-slot="date-picker"
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-lg border-(length:--stroke) border-input bg-card px-3 text-left text-base focus-ring transition-colors disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm",
          !selected && "text-muted-foreground",
          className,
        )}
        aria-describedby={describedBy ? `${valueId} ${describedBy}` : valueId}
        {...props}
      >
        <span id={valueId} className="truncate">
          {selected ? formatDate(selected, locale) : (placeholder ?? labels.chooseDate)}
        </span>
        <CalendarIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto" aria-label={labels.chooseDate}>
        <Calendar
          mode="single"
          required
          autoFocus
          captionLayout={withYearSelect ? "dropdown" : "label"}
          selected={selected}
          defaultMonth={selected}
          startMonth={minDate}
          endMonth={endMonth}
          today={currentDate}
          disabled={[...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
          onSelect={(date) => select(toDateValue(date))}
        />
        {clearable && value && (
          <Button variant="ghost" size="sm" onClick={() => select(null)}>
            {labels.clear}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
