"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  type HomeworkDtoType,
  HomeworkView,
  type HomeworkViewType,
} from "@workspace/contract/homework/homework.schema";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/design-system/components/ui/alert-dialog";
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const listRoutes: Record<HomeworkViewType, string> = {
  [HomeworkView.Assigned]: routes.homework,
  [HomeworkView.Draft]: routes.homeworkDrafts,
  [HomeworkView.Template]: routes.homeworkLibrary,
};

type HomeworkActionsProps = {
  homework: HomeworkDtoType;
};

export function HomeworkActions({ homework: { id, view } }: HomeworkActionsProps) {
  const t = useTranslations("homework.card");
  const toErrorMessage = useErrorMessage();
  const router = useRouter();
  const queryClient = useQueryClient();
  const onError = (error: unknown) => void toast.add({ type: "error", title: toErrorMessage(error) });
  const refreshLists = () => queryClient.invalidateQueries({ queryKey: orpc.homework.list.key() });

  const save = useMutation(
    orpc.homework.saveToLibrary.mutationOptions({
      onSuccess: async () => {
        toast.add({ type: "success", title: t("savedToLibrary") });
        await refreshLists();
      },
      onError,
    }),
  );
  const remove = useMutation(
    orpc.homework.delete.mutationOptions({
      onSuccess: async () => {
        router.push(listRoutes[view]);
        await refreshLists();
      },
      onError,
    }),
  );

  return (
    <>
      {view === HomeworkView.Template ? (
        <Link href={`${routes.homeworkNew}?template=${id}`} className={buttonVariants()}>
          {t("use")}
        </Link>
      ) : (
        <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate({ id })}>
          {t("saveToLibrary")}
        </Button>
      )}
      <Link href={`${routes.homework}/${id}/edit`} className={cn(buttonVariants({ variant: "outline" }))}>
        {t("edit")}
      </Link>
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="ghost" />}>{t("delete.open")}</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("delete.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("delete.description")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>{t("delete.cancel")}</AlertDialogClose>
            <AlertDialogClose
              render={<Button variant="destructive" />}
              disabled={remove.isPending}
              onClick={() => remove.mutate({ id })}
            >
              {t("delete.confirm")}
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
