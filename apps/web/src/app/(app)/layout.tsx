import { Column } from "@workspace/design-system/components/layout/column";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { getActor } from "@/app/_server/actor";
import { routes } from "@/shared/routes.const";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return { title: { default: t("home.title"), template: `%s | ${t("app.title")}` } };
}

export default async function Layout({ children }: PropsWithChildren) {
  if (!(await getActor())) {
    redirect(routes.signIn);
  }

  return (
    <Column as="main" padding="lg" className="mx-auto max-w-4xl">
      {children}
    </Column>
  );
}
