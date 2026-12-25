"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { HomeworkView, type HomeworkViewType } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { HomeworkActions } from "@/module/homework/components/homework-actions";
import { HomeworkContent } from "@/module/homework/components/homework-content";
import { SubmissionBadge } from "@/module/homework/components/submission-badge";
import { orpc } from "@/shared/orpc/orpc.client";

const viewVariants: Record<HomeworkViewType, ComponentProps<typeof Badge>["variant"]> = {
  [HomeworkView.Assigned]: "success",
  [HomeworkView.Draft]: "warning",
  [HomeworkView.Template]: "info",
};

type HomeworkDetailsProps = {
  id: string;
};

export function HomeworkDetails({ id }: HomeworkDetailsProps) {
  const t = useTranslations("homework");
  const format = useFormatter();
  const { data: homework } = useSuspenseQuery(orpc.homework.get.queryOptions({ input: { id } }));
  const { title, view, dueAt, group, works, lesson } = homework;

  return (
    <PageContainer title={title}>
      <Row gap="sm">
        <Badge variant={viewVariants[view]}>{t(`card.view.${view}`)}</Badge>
        {dueAt && <Badge variant="outline">{t("list.due", { date: format.dateTime(dueAt, "dateTime") })}</Badge>}
        {group && <Badge variant="outline">{group.name}</Badge>}
        {lesson && (
          <Badge variant="outline">{t("card.lesson", { date: format.dateTime(lesson.startsAt, "dateTime") })}</Badge>
        )}
      </Row>
      <HomeworkContent homework={homework} />
      {works.length > 0 && (
        <Card>
          <Card.Title as="h2">{t("card.students")}</Card.Title>
          <Column as="ul" gap="sm">
            {works.map((work) => (
              <Row key={work.id} as="li" justify="between">
                <Typography className="min-w-0 break-words">{work.studentName}</Typography>
                {view === HomeworkView.Assigned && <SubmissionBadge status={work.status} isLate={work.isLate} />}
              </Row>
            ))}
          </Column>
        </Card>
      )}
      <Row gap="sm">
        <HomeworkActions homework={homework} />
      </Row>
    </PageContainer>
  );
}
