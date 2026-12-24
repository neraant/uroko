"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { SectionNav } from "@/shared/navigation/section-nav";
import { routes } from "@/shared/routes.const";

const TABS = ["lessons", "homework", "payments", "files", "notes"] as const;

export function StudentNav() {
  const t = useTranslations("student.card");
  const { id } = useParams<{ id: string }>();

  return (
    <SectionNav
      label={t("title")}
      items={TABS.map((tab) => ({ href: `${routes.students}/${id}/${tab}`, label: t(`tabs.${tab}`) }))}
    />
  );
}
