"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { useFormatter, useTranslations } from "next-intl";
import { HomeworkContent } from "@/module/homework/components/homework-content";
import { SubmissionBadge } from "@/module/homework/components/submission-badge";
import { orpc } from "@/shared/orpc/orpc.client";

type MyHomeworkDetailsProps = {
  id: string;
};

export function MyHomeworkDetails({ id }: MyHomeworkDetailsProps) {
  const t = useTranslations("homework");
  const format = useFormatter();
  const { data: homework } = useSuspenseQuery(orpc.homework.getMine.queryOptions({ input: { id } }));
  const { title, tutorName, dueAt, changedAt, status, isLate } = homework;

  return (
    <PageContainer title={title} description={t("mine.from", { name: tutorName })}>
      <Row gap="sm">
        <SubmissionBadge status={status} isLate={isLate} />
        {dueAt && <Badge variant="outline">{t("list.due", { date: format.dateTime(dueAt, "dateTime") })}</Badge>}
      </Row>
      {changedAt && <Banner title={t("mine.changed", { date: format.dateTime(changedAt, "dateTime") })} />}
      <HomeworkContent homework={homework} />
    </PageContainer>
  );
}
