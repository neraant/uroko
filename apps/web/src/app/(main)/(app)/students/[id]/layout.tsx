"use client";

import { useParams } from "next/navigation";
import { type PropsWithChildren, Suspense } from "react";
import { StudentCard } from "@/module/student/components/student-card";

export default function Layout({ children }: PropsWithChildren) {
  const { id } = useParams<{ id: string }>();

  return (
    <Suspense fallback={<StudentCard.Skeleton />}>
      <StudentCard id={id}>{children}</StudentCard>
    </Suspense>
  );
}
