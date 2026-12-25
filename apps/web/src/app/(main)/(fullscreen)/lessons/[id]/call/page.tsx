"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { DeviceTest } from "@/module/call/components/device-test";

export default function Page() {
  const t = useTranslations("call.page");

  return (
    <PageContainer title={t("title")} description={t("description")}>
      <Suspense fallback={<DeviceTest.Skeleton />}>
        <DeviceTest />
      </Suspense>
    </PageContainer>
  );
}
