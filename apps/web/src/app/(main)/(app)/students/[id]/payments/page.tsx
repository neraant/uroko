"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { ChargeList } from "@/module/billing/components/charge-list";

export default function Page() {
  const { id } = useParams<{ id: string }>();

  return (
    <Suspense fallback={<ChargeList.Skeleton />}>
      <ChargeList studentId={id} />
    </Suspense>
  );
}
