"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { CreateStudentDialog } from "@/module/student/components/create-student-dialog";
import { StudentList } from "@/module/student/components/student-list";

export default function Page() {
  const t = useTranslations("student");

  return (
    <PageContainer title={t("list.title")} actions={<CreateStudentDialog label={t("create.open")} />}>
      <Suspense fallback={<StudentList.Skeleton />}>
        <StudentList />
      </Suspense>
    </PageContainer>
  );
}
