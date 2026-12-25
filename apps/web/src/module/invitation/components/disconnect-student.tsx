"use client";

import { useMutation } from "@tanstack/react-query";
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
import { Button } from "@workspace/design-system/components/ui/button";
import { useTranslations } from "next-intl";
import { useAccessMutation } from "@/module/invitation/hooks/use-access-mutation";
import { orpc } from "@/shared/orpc/orpc.client";

export function DisconnectStudent({ studentId }: { studentId: string }) {
  const t = useTranslations("invitation.access");
  const { mutate, isPending } = useMutation(orpc.invitation.disconnect.mutationOptions(useAccessMutation(studentId)));

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" />}>{t("disconnect")}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("disconnectTitle")}</AlertDialogTitle>
          <AlertDialogDescription>{t("disconnectDescription")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>{t("keep")}</AlertDialogClose>
          <Button variant="destructive" disabled={isPending} onClick={() => mutate({ id: studentId })}>
            {t("disconnect")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
