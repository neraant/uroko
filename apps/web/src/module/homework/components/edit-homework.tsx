"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { HomeworkForm } from "@/module/homework/components/homework-form";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type EditHomeworkProps = {
  id: string;
};

export function EditHomework({ id }: EditHomeworkProps) {
  use(browser());
  const t = useTranslations("homework.form");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(orpc.homework.get.queryOptions({ input: { id } }));
  const cardHref = `${routes.homework}/${id}`;
  const { mutate, isPending, error } = useMutation(
    orpc.homework.update.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.homework.key() });
        router.push(cardHref);
      },
    }),
  );

  return (
    <HomeworkForm
      defaultValues={data}
      submitLabel={t("save")}
      cancelHref={cardHref}
      isPending={isPending}
      error={error}
      onSubmit={(values) => mutate({ ...values, id })}
    />
  );
}
