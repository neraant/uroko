import { HomeworkWorkStatus, type HomeworkWorkStatusType } from "@workspace/contract/homework/homework.schema";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

const statusVariants: Record<HomeworkWorkStatusType, ComponentProps<typeof Badge>["variant"]> = {
  [HomeworkWorkStatus.Assigned]: "info",
  [HomeworkWorkStatus.Submitted]: "warning",
  [HomeworkWorkStatus.NeedsChanges]: "coral",
  [HomeworkWorkStatus.Accepted]: "success",
};

type SubmissionBadgeProps = {
  status: HomeworkWorkStatusType;
  isLate: boolean;
};

export function SubmissionBadge({ status, isLate }: SubmissionBadgeProps) {
  const t = useTranslations("homework.status");

  return (
    <Row gap="xs">
      <Badge variant={statusVariants[status]}>{t(status)}</Badge>
      {isLate && <Badge variant="destructive">{t("late")}</Badge>}
    </Row>
  );
}
