"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { CreateFromTemplate, CreateHomework } from "@/module/homework/components/create-homework";
import { HomeworkForm } from "@/module/homework/components/homework-form";

export default function Page() {
  const t = useTranslations("homework.form");
  const searchParams = useSearchParams();
  const templateId = searchParams.get("template");
  const studentId = searchParams.get("student");

  return (
    <PageContainer title={t("newTitle")}>
      <Suspense fallback={<HomeworkForm.Skeleton />}>
        {templateId ? (
          <CreateFromTemplate templateId={templateId} />
        ) : (
          <CreateHomework defaultValues={{ studentIds: studentId ? [studentId] : [] }} />
        )}
      </Suspense>
    </PageContainer>
  );
}
