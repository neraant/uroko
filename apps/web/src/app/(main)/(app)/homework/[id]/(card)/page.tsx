"use client";

import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { HomeworkCard } from "@/module/homework/components/homework-card";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  const workId = useSearchParams().get("work");

  return (
    <Suspense fallback={<HomeworkCard.Skeleton />}>
      <HomeworkCard id={id} workId={workId} />
    </Suspense>
  );
}
