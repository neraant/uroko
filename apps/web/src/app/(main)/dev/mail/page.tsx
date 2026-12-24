"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { DevMailActions } from "@/module/dev-mail/components/dev-mail-actions";
import { DevMailbox } from "@/module/dev-mail/components/dev-mailbox";

export default function Page() {
  const t = useTranslations("notification.devMail");

  return (
    <PageContainer title={t("title")} description={t("description")} actions={<DevMailActions />}>
      <Suspense fallback={<DevMailbox.Skeleton />}>
        <DevMailbox />
      </Suspense>
    </PageContainer>
  );
}
