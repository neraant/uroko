"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { NewHomeworkLink } from "@/module/homework/components/new-homework-link";
import { StudentHomework } from "@/module/homework/components/student-homework";
import { ActiveStudentOnly } from "@/module/student/components/active-student-only";

export default function Page() {
  const { id } = useParams<{ id: string }>();

  return (
    <>
      <Suspense>
        <ActiveStudentOnly id={id}>
          <NewHomeworkLink studentId={id} />
        </ActiveStudentOnly>
      </Suspense>
      <StudentHomework studentId={id} />
    </>
  );
}
