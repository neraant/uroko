"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { BusySlotDtoType } from "@workspace/contract/lesson/busy-slot.schema";
import { DateField } from "@workspace/design-system/components/forms/date-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { TimeField } from "@workspace/design-system/components/forms/time-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { DialogFooter } from "@workspace/design-system/components/ui/dialog";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTimeZone, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { type BusySlotFormType, busySlotFormSchema } from "@/module/lesson/schema/busy-slot-form.schema";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { toLocalTime, toMoment } from "@/shared/format/zoned-time.format";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

export type BusySlotDraftType = Omit<BusySlotDtoType, "id"> & { id?: string };

type BusySlotFormProps = {
  draft: BusySlotDraftType;
  onClose: () => void;
};

export function BusySlotForm({ draft, onClose }: BusySlotFormProps) {
  const t = useTranslations("lesson.busySlot");
  const timeZone = useTimeZone() ?? "UTC";
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const queryClient = useQueryClient();
  const start = toLocalTime(draft.startsAt, timeZone);
  const end = toLocalTime(draft.endsAt, timeZone);
  const { control, handleSubmit, setError, formState } = useForm<BusySlotFormType>({
    resolver: zodResolver(busySlotFormSchema, {
      error: (issue) => (issue.code === "custom" ? t("endBeforeStart") : toIssueText(issue)),
    }),
    defaultValues: {
      title: draft.title ?? "",
      startDate: start.date,
      startTime: start.time,
      endDate: end.date,
      endTime: end.time,
    },
  });

  const options = {
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: orpc.lesson.calendar.key() });
      onClose();
    },
    onError: (error: Error) => setError("root", { message: toErrorMessage(error) }),
  };
  const create = useMutation(orpc.lesson.createBusySlot.mutationOptions(options));
  const update = useMutation(orpc.lesson.updateBusySlot.mutationOptions(options));
  const remove = useMutation(orpc.lesson.deleteBusySlot.mutationOptions(options));
  const isPending = create.isPending || update.isPending || remove.isPending;
  const { id } = draft;

  function save({ title, startDate, startTime, endDate, endTime }: BusySlotFormType) {
    const slot = {
      title: title || null,
      startsAt: toMoment({ date: startDate, time: startTime }, timeZone),
      endsAt: toMoment({ date: endDate, time: endTime }, timeZone),
    };
    if (id) {
      update.mutate({ id, ...slot });
    } else {
      create.mutate(slot);
    }
  }

  return (
    <form method="post" noValidate onSubmit={handleSubmit(save)}>
      <Column gap="lg">
        <FormError>{formState.errors.root?.message}</FormError>
        <TextField
          control={control}
          name="title"
          label={t("fields.title")}
          description={t("fields.titleHint")}
          autoComplete="off"
        />
        <div className="grid grid-cols-[3fr_2fr] items-start gap-3">
          <DateField control={control} name="startDate" label={t("fields.startDate")} />
          <TimeField control={control} name="startTime" label={t("fields.startTime")} />
          <DateField control={control} name="endDate" label={t("fields.endDate")} />
          <TimeField control={control} name="endTime" label={t("fields.endTime")} />
        </div>
        <DialogFooter>
          {id && (
            <Button variant="outline" className="sm:mr-auto" disabled={isPending} onClick={() => remove.mutate({ id })}>
              {t("delete")}
            </Button>
          )}
          <SubmitButton loading={isPending}>{t("save")}</SubmitButton>
        </DialogFooter>
      </Column>
    </form>
  );
}
