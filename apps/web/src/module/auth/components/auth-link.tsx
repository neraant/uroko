import Link from "next/link";
import type { ComponentProps } from "react";

export function AuthLink(props: ComponentProps<typeof Link>) {
  return <Link className="rounded-sm text-sm text-foreground underline focus-ring outline-none" {...props} />;
}
