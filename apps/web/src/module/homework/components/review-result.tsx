import type { WorkReviewDtoType } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useTranslations } from "next-intl";
import type { PropsWithChildren } from "react";
import { WorkContent } from "@/module/homework/components/work-content";

type ReviewResultProps = PropsWithChildren<{
  review: WorkReviewDtoType;
}>;

export function ReviewResult({ review, children }: ReviewResultProps) {
  return (
    <Card gap="lg">
      <ReviewContent review={review} titleAs="h2" />
      {children}
    </Card>
  );
}

export function ReviewContent({ review, titleAs }: { review: WorkReviewDtoType; titleAs: "h2" | "h3" }) {
  const t = useTranslations("homework.review");
  const format = useFormatter();
  const { verdict, completedAt, grade, comment, files } = review;

  return (
    <>
      <Column gap="xs">
        {verdict && <Card.Title as={titleAs}>{t(`verdict.${verdict}`)}</Card.Title>}
        {completedAt && (
          <Typography variant="text-sm" color="muted">
            {t("completedAt", { date: format.dateTime(completedAt, "dateTime") })}
          </Typography>
        )}
      </Column>
      {grade && <Typography className="font-semibold break-words">{t("gradeValue", { grade })}</Typography>}
      <WorkContent content={{ text: comment, files }} />
    </>
  );
}
