import { useMutation } from "@tanstack/react-query";
import type { LessonDtoType } from "@workspace/contract/lesson/lesson.schema";
import { Checkbox } from "@workspace/design-system/components/ui/checkbox";
import { Field, FieldLabel, FieldLegend, FieldSet } from "@workspace/design-system/components/ui/field";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { useRefreshOutcome } from "@/module/lesson/utils/use-refresh-outcome";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type AttendanceItemProps = {
  lessonId: string;
  participant: LessonDtoType["participants"][number];
};

export function AttendanceItem({ lessonId, participant }: AttendanceItemProps) {
  const t = useTranslations("lesson.attendance");
  const id = useId();
  const toErrorMessage = useErrorMessage();
  const refresh = useRefreshOutcome();
  const { studentId, name } = participant;
  const { mutate, isPending, variables } = useMutation(
    orpc.lesson.markAttendance.mutationOptions({
      scope: { id: `attendance:${lessonId}:${studentId}` },
      onSuccess: refresh,
      onError: (error) => toast.add({ type: "error", title: toErrorMessage(error) }),
    }),
  );
  const { isPresent, isCharged } = isPending ? variables : participant;
  const mark = (attendance: { isPresent: boolean; isCharged: boolean }) =>
    mutate({ id: lessonId, studentId, ...attendance });

  return (
    <FieldSet className="gap-3">
      <FieldLegend variant="label">{name}</FieldLegend>
      <Field orientation="horizontal">
        <Checkbox
          id={`${id}-present`}
          checked={isPresent}
          onCheckedChange={(checked) => mark({ isPresent: checked, isCharged: true })}
        />
        <FieldLabel htmlFor={`${id}-present`}>{t("attended")}</FieldLabel>
      </Field>
      {!isPresent && (
        <Field orientation="horizontal">
          <Checkbox
            id={`${id}-charged`}
            checked={isCharged}
            onCheckedChange={(checked) => mark({ isPresent: false, isCharged: checked })}
          />
          <FieldLabel htmlFor={`${id}-charged`}>{t("charged")}</FieldLabel>
        </Field>
      )}
    </FieldSet>
  );
}
