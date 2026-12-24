import { UserRole } from "@workspace/contract/auth/auth.schema";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { requireActor } from "@/app/_server/require-actor";
import { HomeworkNav } from "@/module/homework/components/homework-nav";

export default async function Layout({ children }: PropsWithChildren) {
  const { role } = await requireActor();
  const t = await getTranslations("homework.list");

  return (
    <PageContainer title={t("title")}>
      {role !== UserRole.Student && <HomeworkNav />}
      {children}
    </PageContainer>
  );
}
