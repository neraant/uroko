import { cn } from "@workspace/design-system/lib/utils";
import type { ComponentProps } from "react";

export function DeepWater({
  as: Tag = "section",
  className,
  ...props
}: ComponentProps<"section"> & { as?: "section" | "header" | "footer" }) {
  return (
    <Tag className={cn("bg-sidebar text-sidebar-foreground [--ring:var(--sidebar-ring)]", className)} {...props} />
  );
}
