import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import type { PropsWithChildren } from "react";

type SectionCardProps = PropsWithChildren<{
  title: string;
  link?: { href: string; label: string };
}>;

export function SectionCard({ title, link, children }: SectionCardProps) {
  return (
    <Card as="section" aria-label={title}>
      <Row justify="between">
        <Typography as="h2" variant="heading-sm">
          {title}
        </Typography>
        {link && (
          <Link href={link.href} className="rounded-sm text-sm font-semibold underline focus-ring">
            {link.label}
          </Link>
        )}
      </Row>
      {children}
    </Card>
  );
}
