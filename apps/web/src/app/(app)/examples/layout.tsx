import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("example.page");
  return { title: t("title") };
}

export default function Layout({ children }: PropsWithChildren) {
  return children;
}
