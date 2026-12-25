"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { CreateHomeworkInputType } from "@workspace/contract/homework/homework.schema";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { HomeworkForm } from "@/module/homework/components/homework-form";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const EMPTY: CreateHomeworkInputType = { title: "", description: "", links: [], dueAt: null };

type CreateHomeworkProps = {
  defaultValues?: CreateHomeworkInputType;
};

export function CreateHomework({ defaultValues = EMPTY }: CreateHomeworkProps) {
  const t = useTranslations("homework.form");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation(
    orpc.homework.create.mutationOptions({
      onSuccess: async ({ id }) => {
        await queryClient.invalidateQueries({ queryKey: orpc.homework.key() });
        router.push(`${routes.homework}/${id}`);
      },
    }),
  );

  return (
    <HomeworkForm
      defaultValues={defaultValues}
      submitLabel={t("saveDraft")}
      cancelHref={routes.homework}
      isPending={isPending}
      error={error}
      onSubmit={(values) => mutate(values)}
    />
  );
}

type CreateFromTemplateProps = {
  templateId: string;
};

export function CreateFromTemplate({ templateId }: CreateFromTemplateProps) {
  use(browser());
  const { data } = useSuspenseQuery(orpc.homework.get.queryOptions({ input: { id: templateId } }));

  return <CreateHomework defaultValues={data} />;
}
