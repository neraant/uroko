import { useMutation } from "@tanstack/react-query";
import type { CorrectLessonStatusInputType } from "@workspace/contract/lesson/lesson-outcome.schema";
import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { FieldDescription } from "@workspace/design-system/components/ui/field";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { useRefreshOutcome } from "@/module/lesson/utils/use-refresh-outcome";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type CorrectStatusButtonProps = {
  lessonId: string;
  status: CorrectLessonStatusInputType["status"];
};

export function CorrectStatusButton({ lessonId, status }: CorrectStatusButtonProps) {
  const t = useTranslations("lesson.attendance");
  const hintId = useId();
  const toErrorMessage = useErrorMessage();
  const { mutate, isPending } = useMutation(
    orpc.lesson.correctStatus.mutationOptions({
      onSuccess: useRefreshOutcome(),
      onError: (error) => toast.add({ type: "error", title: toErrorMessage(error) }),
    }),
  );
  const key = status === LessonStatus.Completed ? "markCompleted" : "markCancelled";

  return (
    <Column gap="xs">
      <Button
        variant="outline"
        className="self-start"
        disabled={isPending}
        aria-describedby={hintId}
        onClick={() => mutate({ id: lessonId, status })}
      >
        {t(key)}
      </Button>
      <FieldDescription id={hintId}>{t(`${key}Hint`)}</FieldDescription>
    </Column>
  );
}
