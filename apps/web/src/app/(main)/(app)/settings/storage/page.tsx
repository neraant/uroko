"use client";

import { Suspense } from "react";
import { UsedSpace } from "@/module/file/components/used-space";

export default function Page() {
  return (
    <Suspense fallback={<UsedSpace.Skeleton />}>
      <UsedSpace />
    </Suspense>
  );
}
