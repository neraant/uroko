"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { EditHomework } from "@/module/homework/components/edit-homework";
import { HomeworkForm } from "@/module/homework/components/homework-form";

export default function Page() {
  const t = useTranslations("homework.form");
  const { id } = useParams<{ id: string }>();

  return (
    <PageContainer title={t("editTitle")}>
      <Suspense fallback={<HomeworkForm.Skeleton />}>
        <EditHomework id={id} />
      </Suspense>
    </PageContainer>
  );
}
