"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { MultiComboboxField } from "@workspace/design-system/components/forms/multi-combobox-field";
import { Combobox } from "@workspace/design-system/components/ui/combobox";
import { Field, FieldDescription, FieldLabel } from "@workspace/design-system/components/ui/field";
import { useTranslations } from "next-intl";
import { use, useId } from "react";
import { browser } from "react-dom";
import { type UseFormReturn, useWatch } from "react-hook-form";
import type { HomeworkFormType } from "@/module/homework/schema/homework-form.schema";
import { orpc } from "@/shared/orpc/orpc.client";

type AudienceFieldsProps = {
  form: UseFormReturn<HomeworkFormType>;
  currentStudents: { studentId: string; studentName: string }[];
};

export function AudienceFields({ form, currentStudents }: AudienceFieldsProps) {
  use(browser());
  const t = useTranslations("homework.form");
  const groupFieldId = useId();
  const groupHintId = useId();
  const { control, setValue, clearErrors } = form;
  const { data: students } = useSuspenseQuery(orpc.student.options.queryOptions());
  const { data: groups } = useSuspenseQuery(orpc.group.options.queryOptions());
  const groupId = useWatch({ control, name: "groupId" });

  const getMembers = (id: string | null) => {
    const group = groups.find((candidate) => candidate.id === id);
    return group ? students.filter((student) => group.studentIds.includes(student.id)) : students;
  };
  const members = getMembers(groupId);
  const missingStudents = currentStudents.filter(({ studentId }) => members.every(({ id }) => id !== studentId));

  function chooseGroup(newGroupId: string | null) {
    clearErrors("studentIds");
    setValue("groupId", newGroupId, { shouldDirty: true });
    setValue("studentIds", newGroupId === null ? [] : getMembers(newGroupId).map(({ id }) => id), {
      shouldDirty: true,
    });
  }

  return (
    <>
      {groups.length > 0 && (
        <Field>
          <FieldLabel htmlFor={groupFieldId}>{t("group")}</FieldLabel>
          <Combobox
            id={groupFieldId}
            aria-describedby={groupHintId}
            value={groupId}
            onValueChange={chooseGroup}
            options={groups.map(({ id, name }) => ({ value: id, label: name }))}
          />
          <FieldDescription id={groupHintId}>{t("groupHint")}</FieldDescription>
        </Field>
      )}
      <MultiComboboxField
        control={control}
        name="studentIds"
        label={t("students")}
        placeholder={t("studentsPlaceholder")}
        options={[
          ...members.map(({ id, name }) => ({ value: id, label: name })),
          ...missingStudents.map(({ studentId, studentName }) => ({ value: studentId, label: studentName })),
        ]}
      />
    </>
  );
}
