import { LessonStatus, type LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { useTranslations } from "next-intl";

const VARIANTS = {
  [LessonStatus.Scheduled]: "info",
  [LessonStatus.Completed]: "success",
  [LessonStatus.Cancelled]: "destructive",
} as const;

export function LessonStatusBadge({ status }: { status: LessonStatusType }) {
  const t = useTranslations("lesson.status");
  return <Badge variant={VARIANTS[status]}>{t(status)}</Badge>;
}
