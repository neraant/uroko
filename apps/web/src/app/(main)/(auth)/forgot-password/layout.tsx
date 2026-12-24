import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { pageTitle } from "@/app/_server/page-title";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.forgotPassword");
  return pageTitle(t("title"));
}

export default function Layout({ children }: PropsWithChildren) {
  return children;
}
