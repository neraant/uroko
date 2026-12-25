"use client";

import { HomeworkView } from "@workspace/contract/homework/homework.schema";
import { Suspense } from "react";
import { HomeworkList } from "@/module/homework/components/homework-list";

export default function Page() {
  return (
    <Suspense fallback={<HomeworkList.Skeleton />}>
      <HomeworkList view={HomeworkView.Template} />
    </Suspense>
  );
}
