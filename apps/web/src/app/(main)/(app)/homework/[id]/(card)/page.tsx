"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { HomeworkDetails } from "@/module/homework/components/homework-details";

export default function Page() {
  const { id } = useParams<{ id: string }>();

  return (
    <Suspense fallback={<HomeworkDetails.Skeleton />}>
      <HomeworkDetails id={id} />
    </Suspense>
  );
}
