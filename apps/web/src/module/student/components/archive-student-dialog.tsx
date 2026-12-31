"use client";

import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { CheckboxField } from "@workspace/design-system/components/forms/checkbox-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/design-system/components/ui/dialog";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { useForm } from "react-hook-form";
import { useRefreshStudent } from "@/module/student/hooks/use-refresh-student";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type ArchiveStudentDialogProps = {
  student: { id: string; name: string };
};

export function ArchiveStudentDialog({ student: { id, name } }: ArchiveStudentDialogProps) {
  const t = useTranslations("student.archive");

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>{t("open")}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title", { name })}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <Suspense fallback={<Skeleton className="h-24 w-full" />}>
          <ArchiveStudentForm id={id} />
        </Suspense>
      </DialogContent>
    </Dialog>
  );
}

function ArchiveStudentForm({ id }: { id: string }) {
  const t = useTranslations("student.archive");
  const toErrorMessage = useErrorMessage();
  const refresh = useRefreshStudent();
  const { data: upcoming } = useSuspenseQuery(
    orpc.student.countUpcomingLessons.queryOptions({ input: { id }, staleTime: 0 }),
  );
  const { control, handleSubmit } = useForm({ defaultValues: { cancelLessons: true } });
  const { mutate, isPending, error } = useMutation(orpc.student.archive.mutationOptions({ onSuccess: refresh }));
  const count = upcoming.individual + upcoming.group;

  return (
    <form method="post" noValidate onSubmit={handleSubmit(({ cancelLessons }) => mutate({ id, cancelLessons }))}>
      <Column gap="lg">
        <FormError>{error && toErrorMessage(error)}</FormError>
        {count > 0 && (
          <CheckboxField
            control={control}
            name="cancelLessons"
            label={t("cancelLessons", { count })}
            description={upcoming.group > 0 ? t("groupHint") : t("cancelHint")}
          />
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t("back")}</DialogClose>
          <SubmitButton loading={isPending}>{t("submit")}</SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
