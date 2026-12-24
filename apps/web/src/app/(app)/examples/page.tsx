"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Suspense } from "react";
import { CreateExampleForm } from "@/module/example/components/create-example-form";
import { ExampleList } from "@/module/example/components/example-list";
import { exampleTexts } from "@/module/example/const/texts.const";

export default function Page() {
  return (
    <PageContainer title={exampleTexts.page.title} description={exampleTexts.page.description}>
      <CreateExampleForm />
      <Suspense fallback={<ExampleList.Skeleton />}>
        <ExampleList />
      </Suspense>
    </PageContainer>
  );
}
