"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { HomeworkView, type HomeworkViewType, HomeworkWorkStatus } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Card } from "@workspace/design-system/components/ui/card";
import { useFormatter, useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { HomeworkActions } from "@/module/homework/components/homework-actions";
import { HomeworkContent } from "@/module/homework/components/homework-content";
import { WorkRow } from "@/module/homework/components/work-row";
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
  const lateCount = works.filter(({ isLate }) => isLate).length;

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
          {view === HomeworkView.Assigned && (
            <Row gap="xs">
              <Badge variant="secondary">
                {t("list.submitted", {
                  done: works.filter(({ status }) => status !== HomeworkWorkStatus.Assigned).length,
                  total: works.length,
                })}
              </Badge>
              {lateCount > 0 && <Badge variant="destructive">{t("card.lateCount", { count: lateCount })}</Badge>}
            </Row>
          )}
          <Column as="ul" gap="sm">
            {works.map((work) => (
              <WorkRow key={work.id} homeworkId={id} work={work} isAssigned={view === HomeworkView.Assigned} />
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
