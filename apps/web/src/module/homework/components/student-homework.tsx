"use client";

import { HomeworkView } from "@workspace/contract/homework/homework.schema";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { HomeworkList } from "@/module/homework/components/homework-list";
import { routes } from "@/shared/routes.const";

type StudentHomeworkProps = {
  studentId: string;
};

export function StudentHomework({ studentId }: StudentHomeworkProps) {
  const t = useTranslations("homework.list");

  return (
    <>
      <Link href={`${routes.homeworkNew}?student=${studentId}`} className={`${buttonVariants()} self-start`}>
        {t("create")}
      </Link>
      <Suspense fallback={<HomeworkList.Skeleton />}>
        <HomeworkList view={HomeworkView.Assigned} studentId={studentId} />
      </Suspense>
    </>
  );
}
