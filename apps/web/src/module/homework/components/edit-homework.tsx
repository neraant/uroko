"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTimeZone } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { HomeworkForm } from "@/module/homework/components/homework-form";
import { toFormValues } from "@/module/homework/schema/homework-form.schema";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type EditHomeworkProps = {
  id: string;
};

export function EditHomework({ id }: EditHomeworkProps) {
  use(browser());
  const timeZone = useTimeZone() ?? "UTC";
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: homework } = useSuspenseQuery(orpc.homework.get.queryOptions({ input: { id } }));
  const cardHref = `${routes.homework}/${id}`;
  const { mutateAsync } = useMutation(
    orpc.homework.update.mutationOptions({
      onSuccess: () => {
        router.push(cardHref);
        return queryClient.invalidateQueries({ queryKey: orpc.homework.key() });
      },
    }),
  );

  return (
    <HomeworkForm
      defaultValues={toFormValues(homework, timeZone)}
      homework={homework}
      cancelHref={cardHref}
      onSubmit={(input) => mutateAsync({ ...input, id })}
    />
  );
}
