"use client";

import { useLabels } from "@workspace/design-system/components/layout/labels-provider";
import { Input } from "@workspace/design-system/components/ui/input";
import { formatMoneyInput, parseMoney } from "@workspace/design-system/lib/money";
import { cn } from "@workspace/design-system/lib/utils";
import { type ComponentProps, useId, useState } from "react";

type MoneyInputProps = Omit<ComponentProps<typeof Input>, "value" | "defaultValue" | "onChange" | "type"> & {
  value: number | null;
  onValueChange: (value: number | null) => void;
  currency?: string | null;
};

export function MoneyInput({
  value,
  onValueChange,
  currency,
  className,
  onBlur,
  "aria-describedby": describedBy,
  ...props
}: MoneyInputProps) {
  const { locale } = useLabels();
  const currencyId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const isDraftCurrent = draft !== null && Object.is(parseMoney(draft), value);
  const savedText = value === null || Number.isNaN(value) ? "" : formatMoneyInput(value, locale);

  return (
    <div className="relative w-full">
      <Input
        inputMode="decimal"
        autoComplete="off"
        {...props}
        data-slot="money-input"
        className={cn(currency && "pr-14", className)}
        aria-describedby={[currency && currencyId, describedBy].filter(Boolean).join(" ") || undefined}
        value={isDraftCurrent ? draft : savedText}
        onChange={(event) => {
          setDraft(event.target.value);
          onValueChange(parseMoney(event.target.value));
        }}
        onBlur={(event) => {
          if (!Number.isNaN(value)) setDraft(null);
          onBlur?.(event);
        }}
      />
      {currency && (
        <span
          id={currencyId}
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
        >
          {currency}
        </span>
      )}
    </div>
  );
}
