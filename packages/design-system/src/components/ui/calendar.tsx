"use client";

import { type LocaleType, useLabels } from "@workspace/design-system/components/layout/labels-provider";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { cn } from "@workspace/design-system/lib/utils";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon } from "lucide-react";
import { DayPicker, type DayPickerProps } from "react-day-picker";
import { enUS } from "react-day-picker/locale/en-US";
import { ru } from "react-day-picker/locale/ru";

const DAY_PICKER_LOCALE = { en: enUS, ru } satisfies Record<LocaleType, DayPickerProps["locale"]>;

const CHEVRON = {
  up: ChevronUpIcon,
  down: ChevronDownIcon,
  left: ChevronLeftIcon,
  right: ChevronRightIcon,
} as const;

export function Calendar({ className, classNames, ...props }: DayPickerProps) {
  const { locale } = useLabels();
  const navButton = buttonVariants({ variant: "ghost", size: "icon-sm" });

  return (
    <DayPicker
      locale={DAY_PICKER_LOCALE[locale]}
      showOutsideDays
      className={cn("w-fit", className)}
      classNames={{
        months: "relative flex flex-wrap gap-6",
        month: "flex flex-col gap-3",
        month_caption: "flex h-8 items-center justify-center px-9",
        caption_label: "flex items-center gap-1 text-sm font-semibold capitalize [&_svg]:size-4",
        dropdowns: "flex items-center gap-2",
        dropdown_root:
          "relative flex rounded-md px-1.5 py-1 has-focus-visible:outline-3 has-focus-visible:outline-ring",
        dropdown: "absolute inset-0 cursor-pointer bg-popover text-popover-foreground opacity-0",
        nav: "absolute inset-x-0 top-0 flex justify-between",
        button_previous: cn(navButton, "z-1 aria-disabled:opacity-40"),
        button_next: cn(navButton, "z-1 aria-disabled:opacity-40"),
        month_grid: "border-collapse",
        weekday: "size-10 text-xs font-medium text-muted-foreground",
        day: "group/day p-0.5 text-center text-sm",
        day_button:
          "flex size-9 items-center justify-center rounded-full font-medium focus-ring group-data-disabled/day:opacity-40 group-data-outside/day:text-muted-foreground group-data-selected/day:bg-primary group-data-selected/day:text-primary-foreground group-data-today/day:ring-2 group-data-today/day:ring-coral hover:not-disabled:bg-accent hover:not-disabled:text-accent-foreground",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation = "left", className: iconClassName }) => {
          const Icon = CHEVRON[orientation];
          return <Icon className={iconClassName} />;
        },
      }}
      {...props}
    />
  );
}
