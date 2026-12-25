"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense, use } from "react";
import { EditLessonForm } from "@/module/lesson/components/edit-lesson-form";

export default function Page({ params }: PageProps<"/lessons/[id]/edit">) {
  const { id } = use(params);
  const t = useTranslations("lesson.edit");

  return (
    <PageContainer title={t("title")}>
      <Suspense fallback={<EditLessonForm.Skeleton />}>
        <EditLessonForm id={id} />
      </Suspense>
    </PageContainer>
  );
}
