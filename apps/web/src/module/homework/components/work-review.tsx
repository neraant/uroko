"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { HomeworkWorkStatus } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { toast } from "@workspace/design-system/components/ui/toast";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { ReviewForm } from "@/module/homework/components/review-form";
import { ReviewResult } from "@/module/homework/components/review-result";
import { SubmissionBadge } from "@/module/homework/components/submission-badge";
import { VersionContent } from "@/module/homework/components/version-content";
import { VersionHistory } from "@/module/homework/components/version-history";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type WorkReviewProps = {
  homeworkId: string;
  workId: string;
};

export function WorkReview({ homeworkId, workId }: WorkReviewProps) {
  const t = useTranslations("homework");
  const format = useFormatter();
  const { data: work } = useSuspenseQuery(
    orpc.homework.getWork.queryOptions({ input: { id: homeworkId, workId }, staleTime: 0 }),
  );
  const { homework, studentName, status, isLate, versions } = work;
  const [current, ...earlier] = versions;

  return (
    <PageContainer
      title={homework.title}
      description={studentName}
      actions={
        <Link href={`${routes.homework}/${homeworkId}`} className={buttonVariants({ variant: "outline" })}>
          {t("review.openHomework")}
        </Link>
      }
    >
      <Row gap="sm">
        <SubmissionBadge status={status} isLate={isLate} />
        {homework.dueAt && (
          <Badge variant="outline">{t("list.due", { date: format.dateTime(homework.dueAt, "dateTime") })}</Badge>
        )}
      </Row>
      {current ? (
        <Card gap="lg">
          <Card.Title as="h2">{t("review.version", { number: current.number })}</Card.Title>
          <VersionContent version={current} />
        </Card>
      ) : (
        <Banner title={t("review.nothingSubmitted")} />
      )}
      {current && !current.review && <StartReview homeworkId={homeworkId} workId={workId} />}
      {current?.review && status === HomeworkWorkStatus.Submitted && (
        <ReviewForm
          key={current.id}
          target={{ id: homeworkId, workId, versionId: current.id }}
          review={current.review}
        />
      )}
      {current?.review?.verdict && (
        <ReviewResult review={current.review}>
          <Link href={routes.homeworkReview} className={`${buttonVariants()} self-start`}>
            {t("review.backToQueue")}
          </Link>
        </ReviewResult>
      )}
      <VersionHistory versions={earlier} />
    </PageContainer>
  );
}

function StartReview({ homeworkId, workId }: WorkReviewProps) {
  const t = useTranslations("homework.review");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const start = useMutation(
    orpc.homework.startReview.mutationOptions({
      onError: (error) => void toast.add({ type: "error", title: toErrorMessage(error) }),
      onSettled: () => queryClient.invalidateQueries({ queryKey: orpc.homework.key() }),
    }),
  );

  return (
    <Column gap="sm" align="start">
      <Typography variant="text-sm" color="muted">
        {t("startHint")}
      </Typography>
      <Button disabled={start.isPending} onClick={() => start.mutate({ id: homeworkId, workId })}>
        {t("start")}
      </Button>
    </Column>
  );
}
