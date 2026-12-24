"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { CurrentUser } from "@/module/auth/components/current-user";
import { SignOutButton } from "@/module/auth/components/sign-out-button";
import { LocaleSwitcher } from "@/shared/i18n/locale-switcher";

export default function Page() {
  const t = useTranslations("common.home");

  return (
    <PageContainer
      title={t("title")}
      description={t("description")}
      actions={
        <>
          <LocaleSwitcher />
          <SignOutButton />
        </>
      }
    >
      <Suspense fallback={<CurrentUser.Skeleton />}>
        <CurrentUser />
      </Suspense>
    </PageContainer>
  );
}
