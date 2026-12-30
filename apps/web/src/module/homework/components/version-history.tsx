import type { WorkVersionDtoType } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Card } from "@workspace/design-system/components/ui/card";
import { ChevronDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { ReviewContent } from "@/module/homework/components/review-result";
import { VersionContent } from "@/module/homework/components/version-content";

type VersionHistoryProps = {
  versions: WorkVersionDtoType[];
};

export function VersionHistory({ versions }: VersionHistoryProps) {
  const t = useTranslations("homework");

  if (versions.length === 0) {
    return null;
  }

  return (
    <Card>
      <Card.Title as="h2">{t("review.history")}</Card.Title>
      {versions.map((version) => (
        <details key={version.id} className="group border-t-(length:--stroke) border-border pt-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg font-semibold focus-ring [&::-webkit-details-marker]:hidden">
            <span className="flex flex-wrap items-center gap-2">
              {t("review.version", { number: version.number })}
              {version.isLate && <Badge variant="destructive">{t("status.late")}</Badge>}
            </span>
            <ChevronDownIcon aria-hidden className="size-5 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <Column gap="lg" className="pt-3">
            <VersionContent version={version} />
            {version.review && <ReviewContent review={version.review} titleAs="h3" />}
          </Column>
        </details>
      ))}
    </Card>
  );
}
