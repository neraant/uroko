"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { StudentDtoType } from "@workspace/contract/student/student.schema";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/design-system/components/ui/dialog";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { StudentForm } from "@/module/student/components/student-form";
import { toStudentForm } from "@/module/student/schema/student-form.schema";
import { orpc } from "@/shared/orpc/orpc.client";

type EditStudentDialogProps = {
  student: StudentDtoType;
};

export function EditStudentDialog({ student }: EditStudentDialogProps) {
  const t = useTranslations("student.edit");
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation(
    orpc.student.update.mutationOptions({
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: orpc.student.key() }),
          queryClient.invalidateQueries({ queryKey: orpc.invitation.key() }),
        ]);
        setIsOpen(false);
      },
    }),
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="outline" />}>{t("open")}</DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>
        <StudentForm
          defaultValues={toStudentForm(student)}
          submitLabel={t("submit")}
          onSubmit={(values) => mutateAsync({ ...values, id: student.id })}
        />
      </DialogContent>
    </Dialog>
  );
}
