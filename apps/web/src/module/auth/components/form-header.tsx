import { Card } from "@workspace/design-system/components/ui/card";
import type { ReactNode } from "react";

type FormHeaderProps = {
  title: string;
  description: ReactNode;
};

export function FormHeader({ title, description }: FormHeaderProps) {
  return (
    <Card.Header>
      <Card.Title variant="heading-sm" as="h1">
        {title}
      </Card.Title>
      <Card.Description className="wrap-anywhere">{description}</Card.Description>
    </Card.Header>
  );
}
