"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { usePopupTone } from "@workspace/design-system/components/layout/calm-tone";
import { useLabels } from "@workspace/design-system/components/layout/labels-provider";
import { Input } from "@workspace/design-system/components/ui/input";
import { formatTime, getTimeOptions, parseTime } from "@workspace/design-system/lib/time";
import { type ComponentProps, useCallback, useMemo, useState } from "react";

const FIRST_VISIBLE_TIME = "09:00";

type TimePickerProps = Omit<ComponentProps<typeof Input>, "value" | "defaultValue" | "onChange" | "type"> & {
  value: string | null;
  onValueChange: (value: string | null) => void;
  stepMinutes?: number;
};

export function TimePicker({ value, onValueChange, stepMinutes = 15, onBlur, placeholder, ...props }: TimePickerProps) {
  const { labels, locale } = useLabels();
  const tone = usePopupTone();
  const [draft, setDraft] = useState<string | null>(null);
  const isDraftCurrent = draft !== null && parseTime(draft) === value;
  const times = useMemo(() => getTimeOptions(stepMinutes), [stepMinutes]);
  const options = useMemo(() => times.map((time) => formatTime(time, locale)), [times, locale]);
  const firstVisibleIndex = times.findLastIndex((time) => time <= (value ?? FIRST_VISIBLE_TIME));

  const scrollToFirstVisible = useCallback(
    (list: HTMLDivElement | null) => {
      const item = list?.children[firstVisibleIndex];
      if (list && item instanceof HTMLElement) list.scrollTop = item.offsetTop - list.offsetTop;
    },
    [firstVisibleIndex],
  );

  return (
    <Autocomplete.Root
      items={options}
      value={isDraftCurrent ? draft : value ? formatTime(value, locale) : ""}
      onValueChange={(text) => {
        setDraft(text);
        onValueChange(parseTime(text));
      }}
      filter={isDraftCurrent ? undefined : null}
      openOnInputClick
    >
      <Autocomplete.Input
        render={<Input />}
        data-slot="time-picker"
        placeholder={placeholder ?? labels.chooseTime}
        {...props}
        onBlur={(event) => {
          if (draft === "" || value) setDraft(null);
          onBlur?.(event);
        }}
      />
      <Autocomplete.Portal>
        <Autocomplete.Positioner className="isolate z-50 outline-none" sideOffset={6} align="start">
          <Autocomplete.Popup
            data-slot="time-picker-content"
            {...tone}
            className="w-(--anchor-width) min-w-32 origin-(--transform-origin) rounded-xl border-(length:--stroke) border-border bg-popover font-sans text-popover-foreground shadow-popup transition-[opacity,scale] duration-150 data-empty:hidden data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
          >
            <Autocomplete.List
              ref={scrollToFirstVisible}
              className="max-h-[min(16rem,var(--available-height))] scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 outline-none"
            >
              {(option: string) => (
                <Autocomplete.Item
                  key={option}
                  value={option}
                  className="cursor-default rounded-md px-2.5 py-2 text-sm outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  {option}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
