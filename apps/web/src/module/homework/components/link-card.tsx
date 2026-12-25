import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import Link from "next/link";
import type { PropsWithChildren } from "react";
import { routes } from "@/shared/routes.const";

type LinkCardProps = PropsWithChildren<{
  id: string;
  title: string;
  details: string[];
}>;

export function LinkCard({ id, title, details, children }: LinkCardProps) {
  return (
    <Card as="li" className="relative transition-colors focus-within:border-primary hover:border-primary">
      <Row justify="between">
        <Column gap="xs" minWidth="0" className="flex-1 basis-48">
          <Card.Title as="h2" className="break-words">
            <Link href={`${routes.homework}/${id}`} className="outline-none after:absolute after:inset-0">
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
