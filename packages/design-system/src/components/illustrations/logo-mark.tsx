import { Fish } from "@workspace/design-system/components/illustrations/fish";
import { cn } from "@workspace/design-system/lib/utils";
import type { ComponentProps } from "react";

export function LogoMark({ className, ...props }: Omit<ComponentProps<"svg">, "children" | "viewBox">) {
  return (
    <svg viewBox="0 0 124 92" aria-hidden="true" className={cn("size-7", className)} {...props}>
      <Fish x={77} y={47} />
    </svg>
  );
}
