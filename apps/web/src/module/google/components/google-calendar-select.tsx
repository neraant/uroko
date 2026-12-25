"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { GoogleSettingsDtoType } from "@workspace/contract/google/google.schema";
import { Field, FieldDescription, FieldLabel } from "@workspace/design-system/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/design-system/components/ui/select";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type GoogleCalendarSelectProps = {
  calendars: NonNullable<GoogleSettingsDtoType["calendars"]>;
  calendarId: string | null;
};

export function GoogleCalendarSelect({ calendars, calendarId }: GoogleCalendarSelectProps) {
  const t = useTranslations("google.connection");
  const id = useId();
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { mutate, isPending, variables } = useMutation(
    orpc.google.chooseCalendar.mutationOptions({
      onSuccess: () => toast.add({ type: "success", title: t("saved") }),
      onError: (error) => toast.add({ type: "error", title: toErrorMessage(error) }),
      onSettled: () => queryClient.invalidateQueries({ queryKey: orpc.google.key() }),
    }),
  );
  const options = calendars.map(({ id: value, name }) => ({ value, label: name }));

  return (
    <Field>
      <FieldLabel htmlFor={id}>{t("calendar")}</FieldLabel>
      <Select
        items={options}
        value={isPending ? variables.calendarId : calendarId}
        disabled={isPending}
        onValueChange={(value) => value !== null && value !== calendarId && mutate({ calendarId: value })}
      >
        <SelectTrigger id={id} aria-describedby={`${id}-hint`} className="w-full">
          <SelectValue placeholder={t("chooseCalendar")} />
        </SelectTrigger>
        <SelectContent>
          {options.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription id={`${id}-hint`}>{t("calendarHint")}</FieldDescription>
    </Field>
  );
}
