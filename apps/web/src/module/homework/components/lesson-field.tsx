"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import type { LessonListItemDtoType } from "@workspace/contract/lesson/lesson.schema";
import { LessonPeriod, type LessonPeriodType } from "@workspace/contract/lesson/lesson.schema";
import { ComboboxField } from "@workspace/design-system/components/forms/combobox-field";
import { useFormatter, useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import type { UseFormReturn } from "react-hook-form";
import type { HomeworkFormType } from "@/module/homework/schema/homework-form.schema";
import { orpc } from "@/shared/orpc/orpc.client";

const LESSON_PAGE = 100;

type LessonFieldProps = {
  form: UseFormReturn<HomeworkFormType>;
  lessonId: string | null;
};

export function LessonField({ form, lessonId }: LessonFieldProps) {
  return lessonId === null ? (
    <LessonChoices form={form} current={null} />
  ) : (
    <LessonFieldCurrent form={form} lessonId={lessonId} />
  );
}

function LessonFieldCurrent({ form, lessonId }: { form: UseFormReturn<HomeworkFormType>; lessonId: string }) {
  const { data } = useSuspenseQuery(orpc.lesson.get.queryOptions({ input: { id: lessonId } }));
  return <LessonChoices form={form} current={data} />;
}

async function listEveryLesson(period: LessonPeriodType): Promise<LessonListItemDtoType[]> {
  const items: LessonListItemDtoType[] = [];
  let cursor: string | undefined;
  do {
    const page = await orpc.lesson.list.call({ period, limit: LESSON_PAGE, cursor });
    items.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return items;
}

function LessonChoices({
  form,
  current,
}: {
  form: UseFormReturn<HomeworkFormType>;
  current: LessonListItemDtoType | null;
}) {
  use(browser());
  const t = useTranslations("homework.form");
  const format = useFormatter();
  const upcoming = useSuspenseQuery({
    queryKey: [...orpc.lesson.list.key(), "every", LessonPeriod.Upcoming],
    queryFn: () => listEveryLesson(LessonPeriod.Upcoming),
  });
  const past = useSuspenseQuery({
    queryKey: [...orpc.lesson.list.key(), "every", LessonPeriod.Past],
    queryFn: () => listEveryLesson(LessonPeriod.Past),
  });

  const lessons = [...upcoming.data, ...past.data];
  if (current && lessons.every((lesson) => lesson.id !== current.id)) {
    lessons.unshift(current);
  }

  return (
    <ComboboxField
      control={form.control}
      name="lessonId"
      label={t("lesson")}
      placeholder={t("lessonPlaceholder")}
      options={lessons.map((lesson) => ({
        value: lesson.id,
        label: lesson.title,
        description: format.dateTime(lesson.startsAt, "dateTime"),
      }))}
    />
  );
}
