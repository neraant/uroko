"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { use } from "react";
import { browser } from "react-dom";
import { HomeworkDetails } from "@/module/homework/components/homework-details";
import { MyHomeworkDetails } from "@/module/homework/components/my-homework-details";
import { WorkReview } from "@/module/homework/components/work-review";
import { orpc } from "@/shared/orpc/orpc.client";

type HomeworkCardProps = {
  id: string;
  workId: string | null;
};

export function HomeworkCard({ id, workId }: HomeworkCardProps) {
  use(browser());
  const { data } = useSuspenseQuery(orpc.auth.me.queryOptions());

  if (data.workspace.role === UserRole.Student) {
    return <MyHomeworkDetails id={id} />;
  }
  return workId ? <WorkReview homeworkId={id} workId={workId} /> : <HomeworkDetails id={id} />;
}

function HomeworkCardSkeleton() {
  return (
    <Column gap="xl" aria-hidden>
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-40 w-full rounded-2xl" />
    </Column>
  );
}

HomeworkCard.Skeleton = HomeworkCardSkeleton;
