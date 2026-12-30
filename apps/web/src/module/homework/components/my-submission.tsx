"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { GivenHomeworkDtoType } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { toast } from "@workspace/design-system/components/ui/toast";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { FileLinks } from "@/module/homework/components/file-links";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type MySubmissionProps = {
  homework: Pick<GivenHomeworkDtoType, "id" | "dueAt" | "isLate" | "submittedAt" | "canWithdraw">;
  submission: NonNullable<GivenHomeworkDtoType["submission"]>;
};

export function MySubmission({ homework, submission }: MySubmissionProps) {
  const t = useTranslations("homework.work");
  const format = useFormatter();
  const now = useNow();
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { id, dueAt, isLate, submittedAt, canWithdraw } = homework;
  const { text, files, isMarkedByTutor } = submission;
  const willBeLate = !isLate && dueAt !== null && dueAt < now;

  const withdraw = useMutation(
    orpc.homework.withdraw.mutationOptions({
      onError: (error) => void toast.add({ type: "error", title: toErrorMessage(error) }),
      onSettled: () => queryClient.invalidateQueries({ queryKey: orpc.homework.key() }),
    }),
  );

  return (
    <Card gap="lg">
      <Column gap="xs">
        <Card.Title as="h2">{t("title")}</Card.Title>
        {submittedAt && (
          <Typography variant="text-sm" color="muted">
            {t(isMarkedByTutor ? "markedAt" : "submittedAt", { date: format.dateTime(submittedAt, "dateTime") })}
          </Typography>
        )}
      </Column>
      {text && <Typography className="break-words whitespace-pre-wrap">{text}</Typography>}
      {files.length > 0 && <FileLinks files={files} />}
      {canWithdraw && (
        <Column gap="sm" align="start">
          <Typography variant="text-sm" color="muted">
            {t(willBeLate ? "withdrawLateHint" : "withdrawHint")}
          </Typography>
          <Button variant="outline" disabled={withdraw.isPending} onClick={() => withdraw.mutate({ id })}>
            {t("withdraw")}
          </Button>
        </Column>
      )}
    </Card>
  );
}
