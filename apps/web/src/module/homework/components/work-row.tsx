"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { HomeworkWorkDtoType } from "@workspace/contract/homework/homework.schema";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { SubmissionBadge } from "@/module/homework/components/submission-badge";
import { getWorkPath } from "@/module/homework/utils/work.path";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type WorkRowProps = {
  homeworkId: string;
  work: HomeworkWorkDtoType;
  isAssigned: boolean;
};

export function WorkRow({ homeworkId, work, isAssigned }: WorkRowProps) {
  const t = useTranslations("homework.card");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { id: workId, studentName, status, submittedAt, isLate, canMarkSubmitted, canUndoMark } = work;

  const callbacks = {
    onError: (error: unknown) => void toast.add({ type: "error", title: toErrorMessage(error) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: orpc.homework.key() }),
  };
  const mark = useMutation(orpc.homework.markSubmitted.mutationOptions(callbacks));
  const undo = useMutation(orpc.homework.undoMark.mutationOptions(callbacks));
  const isPending = mark.isPending || undo.isPending;

  return (
    <Row as="li" justify="between" gap="sm">
      {submittedAt ? (
        <Link
          href={getWorkPath(homeworkId, workId)}
          aria-label={t("openWork", { name: studentName })}
          className="min-w-0 break-words text-primary underline-offset-4 focus-ring hover:underline"
        >
          {studentName}
        </Link>
      ) : (
        <Typography className="min-w-0 break-words">{studentName}</Typography>
      )}
      {isAssigned && (
        <Row gap="sm">
          {canMarkSubmitted && (
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              aria-label={t("markSubmittedFor", { name: studentName })}
              onClick={() => mark.mutate({ id: homeworkId, workId })}
            >
              {t("markSubmitted")}
            </Button>
          )}
          {canUndoMark && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isPending}
              aria-label={t("undoMarkFor", { name: studentName })}
              onClick={() => undo.mutate({ id: homeworkId, workId })}
            >
              {t("undoMark")}
            </Button>
          )}
          <SubmissionBadge status={status} isLate={isLate} />
        </Row>
      )}
    </Row>
  );
}
