"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { GroupDetails } from "@/module/group/components/group-details";

export default function Page() {
  const { id } = useParams<{ id: string }>();

  return (
    <Suspense fallback={<GroupDetails.Skeleton />}>
      <GroupDetails id={id} />
    </Suspense>
  );
}
