"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { Account } from "@/module/billing/components/account";

export default function Page() {
  const { id } = useParams<{ id: string }>();

  return (
    <Suspense fallback={<Account.Skeleton />}>
      <Account studentId={id} canEdit />
    </Suspense>
  );
}
