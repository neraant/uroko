"use client";

import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";

type SectionNavProps = {
  label: string;
  items: { href: string; label: string }[];
};

export function SectionNav({ label, items }: SectionNavProps) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="-m-1.5 max-w-full overflow-x-auto p-1.5">
      <ul className="flex w-max gap-1 rounded-xl bg-muted p-1">
        {items.map((item) => {
          const isActive = pathname === item.href;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center rounded-lg px-4 text-sm font-semibold whitespace-nowrap text-muted-foreground focus-ring transition-colors hover:text-foreground",
                  isActive && "bg-card text-primary shadow-[0_var(--press-depth)_0_0_var(--border)] hover:text-primary",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
