"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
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
};

export function CreateHomework({ defaultValues }: CreateHomeworkProps) {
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

  return <CreateHomework defaultValues={toFormValues(data, timeZone)} />;
}
