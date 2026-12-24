"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { cn } from "@workspace/design-system/lib/utils";
import { type ComponentProps, createContext, useContext } from "react";

const CALM_TONE = { "data-tone": "calm" } as const;

const CalmToneContext = createContext(false);

export function CalmTone({ className, ...props }: ComponentProps<typeof Column>) {
  return (
    <CalmToneContext.Provider value={true}>
      <Column
        data-slot="calm-tone"
        className={cn("bg-background font-sans text-foreground", className)}
        {...props}
        {...CALM_TONE}
      />
    </CalmToneContext.Provider>
  );
}

export function usePopupTone() {
  return useContext(CalmToneContext) ? CALM_TONE : undefined;
}
