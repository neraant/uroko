import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function pageTitle(title: string): Promise<Metadata> {
  const t = await getTranslations("common.app");
  return { title: { default: title, template: `%s | ${t("title")}` } };
}
