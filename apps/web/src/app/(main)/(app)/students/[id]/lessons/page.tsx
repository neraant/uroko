"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { Suspense, use } from "react";
import { LessonList } from "@/module/lesson/components/lesson-list";
import { NewLessonLink } from "@/module/lesson/components/new-lesson-link";
import { toAudienceKey } from "@/shared/audience/audience.key";

export default function Page({ params }: PageProps<"/students/[id]/lessons">) {
  const { id } = use(params);

  return (
    <Column gap="xl">
      <Suspense>
        <NewLessonLink audience={toAudienceKey("student", id)} />
      </Suspense>
      <LessonList studentId={id} />
    </Column>
  );
}
