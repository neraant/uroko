"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { HomeworkWorkStatus } from "@workspace/contract/homework/homework.schema";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { useFormatter, useTranslations } from "next-intl";
import { HomeworkContent } from "@/module/homework/components/homework-content";
import { MySubmission } from "@/module/homework/components/my-submission";
import { SubmissionBadge } from "@/module/homework/components/submission-badge";
import { WorkForm } from "@/module/homework/components/work-form";
import { ReviewResult } from "@/module/homework/components/review-result";
import { VersionHistory } from "@/module/homework/components/version-history";
import { orpc } from "@/shared/orpc/orpc.client";

type MyHomeworkDetailsProps = {
  id: string;
};

export function MyHomeworkDetails({ id }: MyHomeworkDetailsProps) {
  const t = useTranslations("homework");
  const format = useFormatter();
  const { data: homework } = useSuspenseQuery(orpc.homework.getMine.queryOptions({ input: { id }, staleTime: 0 }));
  const { title, tutorName, dueAt, changedAt, status, isLate, draft, submission, reviewedVersions } = homework;
  const review = status === HomeworkWorkStatus.Submitted ? null : reviewedVersions[0]?.review;
  const isShownAbove = status === HomeworkWorkStatus.Accepted;

  return (
    <PageContainer title={title} description={t("mine.from", { name: tutorName })}>
      <Row gap="sm">
        <SubmissionBadge status={status} isLate={isLate} />
        {dueAt && <Badge variant="outline">{t("list.due", { date: format.dateTime(dueAt, "dateTime") })}</Badge>}
      </Row>
      {changedAt && <Banner title={t("mine.changed", { date: format.dateTime(changedAt, "dateTime") })} />}
      <HomeworkContent homework={homework} />
      {review && <ReviewResult review={review} />}
      {draft && <WorkForm key={id} homework={homework} draft={draft} />}
      {submission && <MySubmission homework={homework} submission={submission} />}
      {!draft && !submission && <Banner title={t("work.readOnly")} />}
      <VersionHistory versions={isShownAbove ? reviewedVersions.slice(1) : reviewedVersions} />
    </PageContainer>
  );
}
