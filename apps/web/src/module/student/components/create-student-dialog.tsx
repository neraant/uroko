"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Locale } from "@workspace/contract/shared/locale.schema";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/design-system/components/ui/dialog";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { StudentForm } from "@/module/student/components/student-form";
import { createEmptyForm } from "@/module/student/schema/student-form.schema";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type CreateStudentDialogProps = {
  label: string;
};

export function CreateStudentDialog({ label }: CreateStudentDialogProps) {
  const t = useTranslations("student.create");
  const locale = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation(
    orpc.student.create.mutationOptions({
      onSuccess: ({ id }) => {
        void queryClient.invalidateQueries({ queryKey: orpc.student.key() });
        setIsOpen(false);
        router.push(`${routes.students}/${id}`);
      },
    }),
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button />}>{label}</DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <StudentForm
          defaultValues={createEmptyForm(locale === Locale.Ru ? "RUB" : "USD")}
          submitLabel={t("submit")}
          onSubmit={(values) => mutateAsync(values)}
        />
      </DialogContent>
    </Dialog>
  );
}
