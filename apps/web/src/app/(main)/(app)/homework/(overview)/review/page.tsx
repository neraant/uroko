"use client";

import { Suspense } from "react";
import { ReviewQueue } from "@/module/homework/components/review-queue";

export default function Page() {
  return (
    <Suspense fallback={<ReviewQueue.Skeleton />}>
      <ReviewQueue />
    </Suspense>
  );
}
