import { Column } from "@workspace/design-system/components/layout/column";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { PropsWithChildren } from "react";
import { getActor } from "@/app/_server/actor";
import { routes } from "@/shared/routes.const";
import { texts } from "@/shared/texts.const";

export const metadata: Metadata = {
  title: { default: texts.home.title, template: `%s | ${texts.app.title}` },
};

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
