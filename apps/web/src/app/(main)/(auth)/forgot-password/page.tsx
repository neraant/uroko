"use client";

import { useTranslations } from "next-intl";
import { ComingSoon } from "@/shared/layout/coming-soon";

export default function Page() {
  const t = useTranslations("auth.forgotPassword");

  return <ComingSoon title={t("title")} />;
}
