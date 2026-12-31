"use client";

import { useTranslations } from "next-intl";
import { SectionNav } from "@/shared/navigation/section-nav";
import { routes } from "@/shared/routes.const";

export function BoardNav() {
  const t = useTranslations("board");

  return (
    <SectionNav
      label={t("library.title")}
      items={[
        { href: routes.boards, label: t("library.boards") },
        { href: routes.boardTemplates, label: t("templates.title") },
      ]}
    />
  );
}
