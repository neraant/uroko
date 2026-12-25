import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import type { PropsWithChildren } from "react";

type SectionCardProps = PropsWithChildren<{
  title: string;
}>;

export function SectionCard({ title, children }: SectionCardProps) {
  return (
    <Card as="section" aria-label={title}>
      <Typography as="h2" variant="heading-sm">
        {title}
      </Typography>
      {children}
    </Card>
  );
}
