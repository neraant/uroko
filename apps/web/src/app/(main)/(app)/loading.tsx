import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";

export default function Loading() {
  const t = useTranslations("common");

  return (
    <Column gap="xl" role="status" aria-label={t("loading")}>
      <Skeleton className="h-8 w-56 max-w-full" />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </Column>
  );
}
