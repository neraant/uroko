import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Typography } from "@workspace/design-system/components/ui/typography";
import type { ComponentProps, ElementType, ReactNode } from "react";

type EmptyStateProps = Omit<ComponentProps<typeof Column>, "title" | "children"> & {
  illustration?: ReactNode;
  title: string;
  titleAs?: ElementType;
  description?: ReactNode;
  actions?: ReactNode;
};

export function EmptyState({ illustration, title, titleAs = "h2", description, actions, ...props }: EmptyStateProps) {
  return (
    <Column data-slot="empty-state" align="center" gap="xl" padding="lg" {...props}>
      {illustration}
      <Column align="center" gap="sm" className="max-w-md">
        <Typography as={titleAs} variant="heading-md" align="center">
          {title}
        </Typography>
        {description && (
          <Typography color="muted" align="center" className="text-pretty">
            {description}
          </Typography>
        )}
      </Column>
      {actions && <Row justify="center">{actions}</Row>}
    </Column>
  );
}
