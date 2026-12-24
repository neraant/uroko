import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Typography } from "@workspace/design-system/components/ui/typography";
import type { PropsWithChildren, ReactNode } from "react";

type PageProps = PropsWithChildren<{
  title: string;
  description?: string;
  actions?: ReactNode;
}>;

export function PageContainer({ title, description, actions, children }: PageProps) {
  return (
    <Column gap="xl">
      <Row justify="between">
        <Column gap="none" minWidth="0" className="flex-1">
          <Typography as="h1" variant="heading-md">
            {title}
          </Typography>
          {description && (
            <Typography variant="text-sm" color="muted">
              {description}
            </Typography>
          )}
        </Column>
        {actions && (
          <Row gap="sm" wrap={false}>
            {actions}
          </Row>
        )}
      </Row>
      {children}
    </Column>
  );
}
