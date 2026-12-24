"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Suspense } from "react";
import { CurrentUser } from "@/module/auth/components/current-user";
import { SignOutButton } from "@/module/auth/components/sign-out-button";
import { texts } from "@/shared/texts.const";

export default function Page() {
  return (
    <PageContainer title={texts.home.title} description={texts.home.description} actions={<SignOutButton />}>
      <Suspense fallback={<CurrentUser.Skeleton />}>
        <CurrentUser />
      </Suspense>
    </PageContainer>
  );
}
