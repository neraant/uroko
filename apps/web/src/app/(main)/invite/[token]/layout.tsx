import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { EntryCard } from "@/shared/layout/entry-card";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("invitation.page");
  return { title: t("title"), robots: { index: false }, referrer: "no-referrer" };
}

export default function Layout({ children }: PropsWithChildren) {
  return <EntryCard>{children}</EntryCard>;
}
