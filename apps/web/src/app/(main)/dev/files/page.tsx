"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { DevFileList } from "@/module/dev-file/components/dev-file-list";

export default function Page() {
  const t = useTranslations("file.devFiles");

  return (
    <PageContainer title={t("title")} description={t("description")}>
      <DevFileList />
    </PageContainer>
  );
}
