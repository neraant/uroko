"use client";

import { isDefinedError } from "@orpc/client";
import { useMutation } from "@tanstack/react-query";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useFormatter, useTranslations } from "next-intl";
import { useRefreshStudent } from "@/module/student/hooks/use-refresh-student";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type ArchivedBannerProps = {
  id: string;
  archivedAt: Date;
};

export function ArchivedBanner({ id, archivedAt }: ArchivedBannerProps) {
  const t = useTranslations("student.archive");
  const format = useFormatter();
  const toErrorMessage = useErrorMessage();
  const refresh = useRefreshStudent();
  const { mutate, isPending } = useMutation(
    orpc.student.restore.mutationOptions({
      onSuccess: async () => {
        await refresh();
        toast.add({ title: t("restored"), type: "success" });
      },
      onError: (error) => {
        const isCallFull = isDefinedError(error) && error.data.code === LessonErrorCode.GroupTooLarge;
        toast.add({ title: isCallFull ? t("callFull") : toErrorMessage(error), type: "error" });
      },
    }),
  );

  return (
    <Banner
      title={t("bannerTitle", { date: format.dateTime(archivedAt, "date") })}
      actions={
        <Button variant="outline" disabled={isPending} onClick={() => mutate({ id })}>
          {t("restore")}
        </Button>
      }
    >
      {t("bannerDescription")}
    </Banner>
  );
}
