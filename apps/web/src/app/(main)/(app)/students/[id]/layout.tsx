"use client";

import { useParams } from "next/navigation";
import { type PropsWithChildren, Suspense } from "react";
import { StudentAccess } from "@/module/invitation/components/student-access";
import { StudentCard } from "@/module/student/components/student-card";

export default function Layout({ children }: PropsWithChildren) {
  const { id } = useParams<{ id: string }>();

  return (
    <Suspense fallback={<StudentCard.Skeleton />}>
      <StudentCard
        id={id}
        access={
          <Suspense fallback={<StudentAccess.Skeleton />}>
            <StudentAccess studentId={id} />
          </Suspense>
        }
      >
        {children}
      </StudentCard>
    </Suspense>
  );
}
