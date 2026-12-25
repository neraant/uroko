"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { RoleSection } from "@/app/(main)/(app)/dashboard/_sections/role";

export default function Page() {
  const t = useTranslations("dashboard.page");

  return (
    <PageContainer title={t("title")}>
      <Suspense fallback={<RoleSection.Skeleton />}>
        <RoleSection />
      </Suspense>
    </PageContainer>
  );
}
