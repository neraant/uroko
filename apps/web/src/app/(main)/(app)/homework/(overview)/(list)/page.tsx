"use client";

import { Suspense } from "react";
import { HomeworkList } from "@/module/homework/components/homework-list";
import { HomeworkOverview } from "@/module/homework/components/homework-overview";

export default function Page() {
  return (
    <Suspense fallback={<HomeworkList.Skeleton />}>
      <HomeworkOverview />
    </Suspense>
  );
}
