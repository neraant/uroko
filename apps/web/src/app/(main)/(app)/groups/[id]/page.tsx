"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { GroupDetails } from "@/module/group/components/group-details";
import { NewLessonLink } from "@/module/lesson/components/new-lesson-link";
import { toAudienceKey } from "@/shared/audience/audience.key";

export default function Page() {
  const { id } = useParams<{ id: string }>();

  return (
    <Suspense fallback={<GroupDetails.Skeleton />}>
      <GroupDetails id={id} newLesson={<NewLessonLink audience={toAudienceKey("group", id)} />} />
    </Suspense>
  );
}
