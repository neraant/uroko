"use client";

import { UserRole, type UserRoleType } from "@workspace/contract/auth/auth.schema";
import { useTranslations } from "next-intl";
import { SectionNav } from "@/shared/navigation/section-nav";
import { routes } from "@/shared/routes.const";

const SECTIONS = {
  [UserRole.Tutor]: ["profile", "teaching", "notifications", "google", "storage", "account"],
  [UserRole.Student]: ["profile", "notifications", "account"],
  [UserRole.Admin]: ["profile", "notifications", "account"],
} as const;

export function SettingsNav({ role }: { role: UserRoleType }) {
  const t = useTranslations("common.settings");

  return (
    <SectionNav
      label={t("title")}
      items={SECTIONS[role].map((section) => ({ href: `${routes.settings}/${section}`, label: t(section) }))}
    />
  );
}
