"use client";

import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { usePopupTone } from "@workspace/design-system/components/layout/calm-tone";
import { useLabels } from "@workspace/design-system/components/layout/labels-provider";
import { cn } from "@workspace/design-system/lib/utils";
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, useMemo } from "react";

export type ComboboxOptionType = {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
};

type ComboboxInputProps = Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size">;

type ComboboxProps = ComboboxInputProps & {
  options: ComboboxOptionType[];
  value: string | null;
  onValueChange: (value: string | null) => void;
  emptyText?: string;
};

type MultiComboboxProps = ComboboxInputProps & {
  options: ComboboxOptionType[];
  value: string[];
  onValueChange: (value: string[]) => void;
  emptyText?: string;
};

const groupClassName =
  "flex w-full cursor-text items-center gap-1 rounded-lg border-(length:--stroke) border-input bg-card text-base transition-colors has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 has-disabled:cursor-not-allowed has-disabled:opacity-50 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring md:text-sm";
const inputClassName = "min-w-12 flex-1 bg-transparent outline-none placeholder:text-muted-foreground";
const iconButtonClassName =
  "flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground focus-ring hover:text-foreground [&_svg]:size-4";

function ComboboxPopup({ emptyText }: { emptyText?: string }) {
  const tone = usePopupTone();
  const { labels } = useLabels();

  return (
    <ComboboxPrimitive.Portal>
      <ComboboxPrimitive.Positioner className="isolate z-50 outline-none" sideOffset={6} align="start">
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          {...tone}
          className="w-(--anchor-width) max-w-(--available-width) min-w-56 origin-(--transform-origin) rounded-xl border-(length:--stroke) border-border bg-popover font-sans text-popover-foreground shadow-popup transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
        >
          <ComboboxPrimitive.Empty className="text-sm text-muted-foreground not-empty:p-4">
            {emptyText ?? labels.noMatches}
          </ComboboxPrimitive.Empty>
          <ComboboxPrimitive.List className="max-h-[min(20rem,var(--available-height))] scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 outline-none data-empty:p-0">
            {(option: ComboboxOptionType) => (
              <ComboboxPrimitive.Item
                key={option.value}
                value={option.value}
                data-slot="combobox-item"
                className="group/item flex cursor-default items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
              >
                {option.icon}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{option.label}</span>
                  {option.description && (
                    <span className="truncate text-xs text-muted-foreground group-data-highlighted/item:text-accent-foreground">
                      {option.description}
                    </span>
                  )}
                </span>
                <ComboboxPrimitive.ItemIndicator>
                  <CheckIcon className="size-4" />
                </ComboboxPrimitive.ItemIndicator>
              </ComboboxPrimitive.Item>
            )}
          </ComboboxPrimitive.List>
        </ComboboxPrimitive.Popup>
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

function useOptionItems(options: ComboboxOptionType[]) {
  return useMemo(
    () =>
      ComboboxPrimitive.createItems(options, {
        getValue: (option) => option.value,
        getLabel: (option) => option.label,
      }),
    [options],
  );
}

export function Combobox({
  options,
  value,
  onValueChange,
  emptyText,
  disabled,
  className,
  ...inputProps
}: ComboboxProps) {
  const { labels } = useLabels();
  const items = useOptionItems(options);

  return (
    <ComboboxPrimitive.Root
      items={items}
      value={value}
      onValueChange={(nextValue) => onValueChange(nextValue)}
      disabled={disabled}
      autoHighlight
    >
      <ComboboxPrimitive.InputGroup data-slot="combobox" className={cn(groupClassName, "h-10 pr-1.5 pl-3", className)}>
        <ComboboxPrimitive.Input {...inputProps} className={inputClassName} />
        <ComboboxPrimitive.Clear aria-label={labels.clear} className={iconButtonClassName}>
          <XIcon />
        </ComboboxPrimitive.Clear>
        <ComboboxPrimitive.Trigger aria-label={labels.openList} className={iconButtonClassName}>
          <ChevronDownIcon />
        </ComboboxPrimitive.Trigger>
      </ComboboxPrimitive.InputGroup>
      <ComboboxPopup emptyText={emptyText} />
    </ComboboxPrimitive.Root>
  );
}

export function MultiCombobox({
  options,
  value,
  onValueChange,
  emptyText,
  disabled,
  className,
  placeholder,
  ...inputProps
}: MultiComboboxProps) {
  const { labels } = useLabels();
  const items = useOptionItems(options);
  const chips = value.map((item) => ({
    value: item,
    label: options.find((option) => option.value === item)?.label ?? item,
  }));

  return (
    <ComboboxPrimitive.Root
      multiple
      items={items}
      value={value}
      onValueChange={(nextValue) => onValueChange(nextValue)}
      disabled={disabled}
      autoHighlight
    >
      <ComboboxPrimitive.InputGroup
        data-slot="multi-combobox"
        className={cn(groupClassName, "min-h-10 py-1.5 pr-1.5 pl-2", className)}
      >
        <ComboboxPrimitive.Chips className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {chips.map((chip) => (
            <ComboboxPrimitive.Chip
              key={chip.value}
              aria-label={chip.label}
              className="flex max-w-full items-center gap-1 rounded-md bg-secondary py-0.5 pr-0.5 pl-2 text-sm font-medium text-secondary-foreground focus-ring"
            >
              <span className="truncate">{chip.label}</span>
              <ComboboxPrimitive.ChipRemove
                aria-label={labels.removeItem.replace("{name}", () => chip.label)}
                className="flex size-6 shrink-0 items-center justify-center rounded-md focus-ring hover:bg-card [&_svg]:size-3.5"
              >
                <XIcon />
              </ComboboxPrimitive.ChipRemove>
            </ComboboxPrimitive.Chip>
          ))}
          <ComboboxPrimitive.Input
            {...inputProps}
            placeholder={chips.length > 0 ? undefined : placeholder}
            className={cn(inputClassName, "h-7 pl-1")}
          />
        </ComboboxPrimitive.Chips>
        <ComboboxPrimitive.Trigger aria-label={labels.openList} className={iconButtonClassName}>
          <ChevronDownIcon />
        </ComboboxPrimitive.Trigger>
      </ComboboxPrimitive.InputGroup>
      <ComboboxPopup emptyText={emptyText} />
    </ComboboxPrimitive.Root>
  );
}
