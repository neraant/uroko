"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { StudentNotes } from "@/module/student/components/student-notes";

export default function Page() {
  const { id } = useParams<{ id: string }>();

  return (
    <Suspense fallback={<StudentNotes.Skeleton />}>
      <StudentNotes id={id} />
    </Suspense>
  );
}
