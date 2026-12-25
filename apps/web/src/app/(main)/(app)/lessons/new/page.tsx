"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense, use } from "react";
import { CreateLessonForm } from "@/module/lesson/components/create-lesson-form";

export default function Page({ searchParams }: PageProps<"/lessons/new">) {
  const { with: audience, start } = use(searchParams);
  const t = useTranslations("lesson.create");

  return (
    <PageContainer title={t("title")}>
      <Suspense fallback={<CreateLessonForm.Skeleton />}>
        <CreateLessonForm
          audience={typeof audience === "string" ? audience : undefined}
          start={typeof start === "string" ? start : undefined}
        />
      </Suspense>
    </PageContainer>
  );
}
