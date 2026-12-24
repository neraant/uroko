"use client";

import { PaymentsIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useTranslations } from "next-intl";

export default function Page() {
  const t = useTranslations("billing.page");

  return (
    <PageContainer title={t("title")}>
      <EmptyState
        illustration={<PaymentsIllustration />}
        title={t("empty.title")}
        description={t("empty.description")}
      />
    </PageContainer>
  );
}
