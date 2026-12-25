"use client";

import { Suspense, use } from "react";
import { AttendanceSection } from "@/app/(main)/(app)/lessons/[id]/_sections/attendance";
import { BoardsSection } from "@/app/(main)/(app)/lessons/[id]/_sections/boards";
import { CallSection } from "@/app/(main)/(app)/lessons/[id]/_sections/call";
import { HomeworkSection } from "@/app/(main)/(app)/lessons/[id]/_sections/homework";
import { MaterialsSection } from "@/app/(main)/(app)/lessons/[id]/_sections/materials";
import { PaymentSection } from "@/app/(main)/(app)/lessons/[id]/_sections/payment";
import { RecordingsSection } from "@/app/(main)/(app)/lessons/[id]/_sections/recordings";
import { LessonOverview } from "@/module/lesson/components/lesson-overview";

export default function Page({ params }: PageProps<"/lessons/[id]">) {
  const { id } = use(params);

  return (
    <Suspense fallback={<LessonOverview.Skeleton />}>
      <LessonOverview id={id}>
        <CallSection lessonId={id} />
        <MaterialsSection lessonId={id} />
        <BoardsSection lessonId={id} />
        <HomeworkSection lessonId={id} />
        <RecordingsSection lessonId={id} />
        <AttendanceSection lessonId={id} />
        <PaymentSection lessonId={id} />
      </LessonOverview>
    </Suspense>
  );
}
