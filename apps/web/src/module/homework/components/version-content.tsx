import type { WorkVersionDtoType } from "@workspace/contract/homework/homework.schema";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useTranslations } from "next-intl";
import { WorkContent } from "@/module/homework/components/work-content";

type VersionContentProps = {
  version: WorkVersionDtoType;
};

export function VersionContent({ version }: VersionContentProps) {
  const t = useTranslations("homework.review");
  const format = useFormatter();
  const date = format.dateTime(version.submittedAt, "dateTime");

  return (
    <>
      <Typography variant="text-sm" color="muted">
        {t(version.isMarkedByTutor ? "markedAt" : "submittedAt", { date })}
      </Typography>
      <WorkContent content={version} />
    </>
  );
}
