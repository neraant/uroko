import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import type { PropsWithChildren } from "react";

type LinkCardProps = PropsWithChildren<{
  href: string;
  title: string;
  details: string[];
  className?: string;
}>;

export function LinkCard({ href, title, details, className, children }: LinkCardProps) {
  return (
    <Card
      as="li"
      className={cn("relative transition-colors focus-within:border-primary hover:border-primary", className)}
    >
      <Row justify="between">
        <Column gap="xs" minWidth="0" className="flex-1 basis-48">
          <Card.Title as="h2" className="break-words">
            <Link href={href} className="outline-none after:absolute after:inset-0">
              {title}
            </Link>
          </Card.Title>
          {details.filter(Boolean).map((detail, index) => (
            <Card.Description key={index} className="break-words">
              {detail}
            </Card.Description>
          ))}
        </Column>
        {children}
      </Row>
    </Card>
  );
}
