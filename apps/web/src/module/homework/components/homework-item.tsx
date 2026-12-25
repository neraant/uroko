import type { HomeworkListItemType } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Card } from "@workspace/design-system/components/ui/card";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { routes } from "@/shared/routes.const";

type HomeworkItemProps = {
  homework: HomeworkListItemType;
};

export function HomeworkItem({ homework }: HomeworkItemProps) {
  const t = useTranslations("homework.list");
  const format = useFormatter();
  const { id, title, dueAt, createdAt, workCounts } = homework;
  const total = Object.values(workCounts).reduce((sum, count) => sum + count, 0);

  return (
    <Card as="li" className="relative transition-colors focus-within:border-primary hover:border-primary">
      <Row justify="between">
        <Column gap="xs" minWidth="0" className="flex-1 basis-48">
          <Card.Title as="h2" className="break-words">
            <Link href={`${routes.homework}/${id}`} className="outline-none after:absolute after:inset-0">
              {title}
            </Link>
          </Card.Title>
          <Card.Description>
            {dueAt
              ? t("due", { date: format.dateTime(dueAt, "dateTime") })
              : t("created", { date: format.dateTime(createdAt, "date") })}
          </Card.Description>
        </Column>
        {total > 0 && <Badge variant="secondary">{t("submitted", { done: total - workCounts.assigned, total })}</Badge>}
      </Row>
    </Card>
  );
}
