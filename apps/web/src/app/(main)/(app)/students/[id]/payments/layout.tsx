import { CalmTone } from "@workspace/design-system/components/layout/calm-tone";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { pageTitle } from "@/app/_server/page-title";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("student.card.tabs");
  return pageTitle(t("payments"));
}

export default function Layout({ children }: PropsWithChildren) {
  return <CalmTone className="bg-transparent">{children}</CalmTone>;
}
