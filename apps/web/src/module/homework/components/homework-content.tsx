import type { HomeworkDtoType } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";

type HomeworkContentProps = {
  homework: Pick<HomeworkDtoType, "description" | "links">;
};

export function HomeworkContent({ homework: { description, links } }: HomeworkContentProps) {
  const t = useTranslations("homework.card");

  if (!description && links.length === 0) {
    return null;
  }

  return (
    <Card gap="lg">
      {description && <Typography className="break-words whitespace-pre-wrap">{description}</Typography>}
      {links.length > 0 && (
        <Column gap="xs">
          <Card.Title as="h2">{t("links")}</Card.Title>
          <Column as="ul" gap="xs">
            {links.map((link, index) => (
              <li key={index}>
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-primary underline-offset-4 focus-ring hover:underline"
                >
                  {link}
                </a>
              </li>
            ))}
          </Column>
        </Column>
      )}
    </Card>
  );
}
