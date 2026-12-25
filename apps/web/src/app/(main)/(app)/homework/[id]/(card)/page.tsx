"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { HomeworkCard } from "@/module/homework/components/homework-card";

export default function Page() {
  const { id } = useParams<{ id: string }>();

  return (
    <Suspense fallback={<HomeworkCard.Skeleton />}>
      <HomeworkCard id={id} />
    </Suspense>
  );
}
