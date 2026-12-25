"use client";

import { useTranslations } from "next-intl";
import { SectionNav } from "@/shared/navigation/section-nav";
import { routes } from "@/shared/routes.const";

export function HomeworkNav() {
  const t = useTranslations("homework");

  return (
    <SectionNav
      label={t("list.title")}
      items={[
        { href: routes.homework, label: t("tabs.assignments") },
        { href: routes.homeworkDrafts, label: t("tabs.drafts") },
        { href: routes.homeworkLibrary, label: t("tabs.library") },
        { href: routes.homeworkReview, label: t("tabs.review") },
      ]}
    />
  );
}
