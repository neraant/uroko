"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { LessonCalendar } from "@/module/lesson/components/calendar/lesson-calendar";
import { NewLessonLink } from "@/module/lesson/components/new-lesson-link";

export default function Page() {
  const t = useTranslations("lesson.calendar");

  return (
    <PageContainer
      title={t("title")}
      actions={
        <Suspense>
          <NewLessonLink />
        </Suspense>
      }
    >
      <Suspense fallback={<LessonCalendar.Skeleton />}>
        <LessonCalendar />
      </Suspense>
    </PageContainer>
  );
}
