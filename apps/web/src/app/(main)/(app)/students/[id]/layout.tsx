"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { type PropsWithChildren, Suspense } from "react";
import { StudentAccess } from "@/module/invitation/components/student-access";
import { StudentNav } from "@/module/student/components/student-nav";

export default function Layout({ children }: PropsWithChildren) {
  const t = useTranslations("student.card");
  const { id } = useParams<{ id: string }>();

  return (
    <PageContainer title={t("title")}>
      <Suspense fallback={<StudentAccess.Skeleton />}>
        <StudentAccess studentId={id} />
      </Suspense>
      <StudentNav />
      {children}
    </PageContainer>
  );
}
