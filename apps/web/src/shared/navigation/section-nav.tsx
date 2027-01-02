"use client";

import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type SectionNavProps = {
  label: string;
  items: { href: string; label: string }[];
};

export function SectionNav({ label, items }: SectionNavProps) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const activeRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const [nav, active] = [navRef.current, activeRef.current];
    if (nav && active) {
      nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
    }
  }, [pathname]);

  return (
    <nav ref={navRef} aria-label={label} className="relative -m-1.5 max-w-full overflow-x-auto p-1.5">
      <ul className="flex w-max gap-1 rounded-xl bg-muted p-1">
        {items.map((item) => {
          const isActive = pathname === item.href;

          return (
            <li key={item.href} ref={isActive ? activeRef : undefined}>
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
