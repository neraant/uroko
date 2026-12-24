import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { pageTitle } from "@/app/_server/page-title";
import { requireRole } from "@/app/_server/require-actor";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.settings");
  return pageTitle(t("teaching"));
}

export default async function Layout({ children }: PropsWithChildren) {
  await requireRole(UserRole.Tutor);
  return children;
}
