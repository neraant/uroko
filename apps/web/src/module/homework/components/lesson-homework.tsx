"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { HomeworkView } from "@workspace/contract/homework/homework.schema";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Suspense, use } from "react";
import { browser } from "react-dom";
import { HomeworkList } from "@/module/homework/components/homework-list";
import { MyHomeworkList } from "@/module/homework/components/my-homework-list";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type LessonHomeworkProps = {
  lessonId: string;
};

export function LessonHomework({ lessonId }: LessonHomeworkProps) {
  use(browser());
  const t = useTranslations("homework.lesson");
  const { data } = useSuspenseQuery(orpc.auth.me.queryOptions());
  const isTutor = data.workspace.role !== UserRole.Student;
  const empty = (
    <Typography variant="text-sm" color="muted">
      {t("empty")}
    </Typography>
  );

  return (
    <>
      {isTutor && (
        <Link href={`${routes.homeworkNew}?lesson=${lessonId}`} className={`${buttonVariants()} self-start`}>
          {t("create")}
        </Link>
      )}
      <Suspense fallback={<HomeworkList.Skeleton />}>
        {isTutor ? (
          <HomeworkList view={HomeworkView.Assigned} lessonId={lessonId} empty={empty} />
        ) : (
          <MyHomeworkList lessonId={lessonId} empty={empty} />
        )}
      </Suspense>
    </>
  );
}

LessonHomework.Skeleton = HomeworkList.Skeleton;
