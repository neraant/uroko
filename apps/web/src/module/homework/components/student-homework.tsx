"use client";

import { HomeworkView } from "@workspace/contract/homework/homework.schema";
import { Suspense } from "react";
import { HomeworkList } from "@/module/homework/components/homework-list";

type StudentHomeworkProps = {
  studentId: string;
};

export function StudentHomework({ studentId }: StudentHomeworkProps) {
  return (
    <Suspense fallback={<HomeworkList.Skeleton />}>
      <HomeworkList view={HomeworkView.Assigned} studentId={studentId} />
    </Suspense>
  );
}
