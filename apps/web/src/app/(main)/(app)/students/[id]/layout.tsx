import { PageContainer } from "@workspace/design-system/components/layout/page";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { StudentNav } from "@/module/student/components/student-nav";

export default async function Layout({ children }: PropsWithChildren) {
  const t = await getTranslations("student.card");

  return (
    <PageContainer title={t("title")}>
      <StudentNav />
      {children}
    </PageContainer>
  );
}
