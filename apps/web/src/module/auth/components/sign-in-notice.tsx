"use client";

import { PROVIDER_PARAM } from "@workspace/contract/auth/auth.return-path";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

export function SignInNotice() {
  const t = useTranslations("auth.signIn");
  const params = useSearchParams();

  if (params.has("error") && !params.has(PROVIDER_PARAM)) {
    return (
      <Banner variant="warning" title={t("linkExpired.title")}>
        {t("linkExpired.description")}
      </Banner>
    );
  }
  if (params.has("confirmed")) {
    return <Banner variant="success" title={t("confirmed")} />;
  }
  if (params.has("deleted")) {
    return <Banner variant="success" title={t("accountDeleted")} />;
  }
  return params.has("reset") ? <Banner variant="success" title={t("passwordChanged")} /> : null;
}
