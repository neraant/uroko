"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { MyAccounts } from "@/module/billing/components/my-accounts";

export default function Page() {
  const t = useTranslations("billing.page");

  return (
    <PageContainer title={t("title")}>
      <Suspense fallback={<MyAccounts.Skeleton />}>
        <MyAccounts />
      </Suspense>
    </PageContainer>
  );
}
