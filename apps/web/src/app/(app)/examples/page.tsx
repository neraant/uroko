"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { CreateExampleForm } from "@/module/example/components/create-example-form";
import { ExampleList } from "@/module/example/components/example-list";

export default function Page() {
  const t = useTranslations("example.page");

  return (
    <PageContainer title={t("title")} description={t("description")}>
      <CreateExampleForm />
      <Suspense fallback={<ExampleList.Skeleton />}>
        <ExampleList />
      </Suspense>
    </PageContainer>
  );
}
