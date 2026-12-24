"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { ComingSoon } from "@/shared/layout/coming-soon";

export default function Page() {
  const t = useTranslations("chat.card");

  return (
    <PageContainer title={t("title")}>
      <ComingSoon />
    </PageContainer>
  );
}
