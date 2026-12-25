"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { DevUpload } from "@/module/dev-upload/components/dev-upload";

export default function Page() {
  const t = useTranslations("file.devUpload");

  return (
    <PageContainer title={t("title")} description={t("description")}>
      <DevUpload />
    </PageContainer>
  );
}
