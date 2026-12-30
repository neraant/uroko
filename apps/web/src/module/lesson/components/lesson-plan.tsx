"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { type PropsWithChildren, use } from "react";
import { browser } from "react-dom";
import { orpc } from "@/shared/orpc/orpc.client";

type LessonPlanProps = {
  lessonId: string;
};

export function LessonPlan({ lessonId }: LessonPlanProps) {
  use(browser());
  const t = useTranslations("lesson.plan");
  const { data } = useSuspenseQuery(orpc.lesson.materials.queryOptions({ input: { id: lessonId } }));

  return data.plan ? (
    <LessonPlanText>{data.plan}</LessonPlanText>
  ) : (
    <Typography variant="text-sm" color="muted">
      {t("empty")}
    </Typography>
  );
}

export function LessonPlanText({ children }: PropsWithChildren) {
  return (
    <Typography variant="text-sm" className="wrap-anywhere whitespace-pre-wrap">
      {children}
    </Typography>
  );
}

function LessonPlanSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </Column>
  );
}

LessonPlan.Skeleton = LessonPlanSkeleton;
