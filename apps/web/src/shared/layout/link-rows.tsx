import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import type { PropsWithChildren, ReactNode } from "react";

const SKELETON_ROWS = 3;

export function LinkRows({ children }: PropsWithChildren) {
  return (
    <Column as="ul" gap="none" className="divide-y divide-border">
      {children}
    </Column>
  );
}

type LinkRowProps = PropsWithChildren<{
  href: string;
  title: string;
  description?: ReactNode;
}>;

export function LinkRow({ href, title, description, children }: LinkRowProps) {
  return (
    <Row
      as="li"
      justify="between"
      className="relative -mx-2 rounded-lg px-2 py-3 transition-colors focus-within:bg-muted hover:bg-muted"
    >
      <Column gap="xs" minWidth="0" className="flex-1 basis-40">
        <Link
          href={href}
          className="rounded-sm text-sm font-semibold break-words focus-ring outline-none after:absolute after:inset-0"
        >
          {title}
        </Link>
        {description && (
          <Typography variant="text-sm" color="muted" className="break-words">
            {description}
          </Typography>
        )}
      </Column>
      {children}
    </Row>
  );
}

function LinkRowsSkeleton() {
  return (
    <Column aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </Column>
  );
}

LinkRows.Skeleton = LinkRowsSkeleton;
