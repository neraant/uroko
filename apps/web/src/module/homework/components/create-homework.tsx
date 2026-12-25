"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { HomeworkView } from "@workspace/contract/homework/homework.schema";
import { useRouter } from "next/navigation";
import { useTimeZone } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { HomeworkForm } from "@/module/homework/components/homework-form";
import { EMPTY_HOMEWORK, type HomeworkFormType, toFormValues } from "@/module/homework/schema/homework-form.schema";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type CreateHomeworkProps = {
  defaultValues?: Partial<HomeworkFormType>;
  files?: FileDtoType[];
};

export function CreateHomework({ defaultValues, files = [] }: CreateHomeworkProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation(
    orpc.homework.create.mutationOptions({
      onSuccess: ({ id }) => {
        router.push(`${routes.homework}/${id}`);
        return queryClient.invalidateQueries({ queryKey: orpc.homework.key() });
      },
    }),
  );

  return (
    <HomeworkForm
      defaultValues={{ ...EMPTY_HOMEWORK, ...defaultValues }}
      homework={{ view: HomeworkView.Draft, works: [], files, lesson: null }}
      cancelHref={routes.homework}
      onSubmit={(input) => mutateAsync(input)}
    />
  );
}

type CreateFromTemplateProps = {
  templateId: string;
};

export function CreateFromTemplate({ templateId }: CreateFromTemplateProps) {
  use(browser());
  const timeZone = useTimeZone() ?? "UTC";
  const { data } = useSuspenseQuery(orpc.homework.get.queryOptions({ input: { id: templateId } }));

  return <CreateHomework defaultValues={toFormValues(data, timeZone)} files={data.files} />;
}

type CreateFromLessonProps = {
  lessonId: string;
};

export function CreateFromLesson({ lessonId }: CreateFromLessonProps) {
  use(browser());
  const { data: lesson } = useSuspenseQuery(orpc.lesson.get.queryOptions({ input: { id: lessonId } }));
  const { data: students } = useSuspenseQuery(orpc.student.options.queryOptions());
  const openIds = new Set(students.map(({ id }) => id));
  const participantIds = lesson.participants.map(({ studentId }) => studentId);
  const studentIds = participantIds.filter((id) => openIds.has(id));

  return <CreateHomework defaultValues={{ lessonId, studentIds }} />;
}

type CreateFromStudentProps = {
  studentId: string;
};

export function CreateFromStudent({ studentId }: CreateFromStudentProps) {
  use(browser());
  const { data: students } = useSuspenseQuery(orpc.student.options.queryOptions());
  const isOpen = students.some(({ id }) => id === studentId);

  return <CreateHomework defaultValues={{ studentIds: isOpen ? [studentId] : [] }} />;
}
