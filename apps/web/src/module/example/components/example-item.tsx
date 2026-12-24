"use client";

import type { ExampleDtoType } from "@workspace/contract/example/example.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { useState } from "react";
import { RenameExampleForm } from "@/module/example/components/rename-example-form";
import { exampleTexts } from "@/module/example/const/texts.const";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

type ExampleItemProps = {
  example: ExampleDtoType;
};

export function ExampleItem({ example }: ExampleItemProps) {
  const [isRenaming, setIsRenaming] = useState(false);

  return (
    <Card as="li">
      {isRenaming ? (
        <RenameExampleForm example={example} onClose={() => setIsRenaming(false)} />
      ) : (
        <Row justify="between" wrap={false}>
          <Column gap="xs" minWidth="0">
            <Card.Title as="h3" className="break-words">
              {example.title}
            </Card.Title>
            <Card.Description>{dateFormat.format(example.createdAt)}</Card.Description>
          </Column>
          <Button variant="outline" onClick={() => setIsRenaming(true)}>
            {exampleTexts.rename.open}
          </Button>
        </Row>
      )}
    </Card>
  );
}
