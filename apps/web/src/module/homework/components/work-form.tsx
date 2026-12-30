"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import {
  type GivenHomeworkDtoType,
  HOMEWORK_FILES_MAX,
  type WorkContentDtoType,
  workContentInputSchema,
} from "@workspace/contract/homework/homework.schema";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useNow, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { DraftState } from "@/module/homework/components/draft-state";
import { getWorkScope, useDraftAutosave } from "@/module/homework/hooks/use-draft-autosave";
import { unsentWork } from "@/shared/auth/unsent-work.store";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { FilesField } from "@/shared/file/files-field";
import { useFileUploads } from "@/shared/file/use-file-uploads";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

const workFormSchema = workContentInputSchema.pick({ text: true });
type WorkFormType = z.infer<typeof workFormSchema>;

type WorkFormProps = {
  homework: Pick<GivenHomeworkDtoType, "id" | "dueAt">;
  draft: WorkContentDtoType;
};

export function WorkForm({ homework: { id, dueAt }, draft }: WorkFormProps) {
  const t = useTranslations("homework.work");
  const now = useNow();
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const queryClient = useQueryClient();
  const { data: scope } = useSuspenseQuery(orpc.auth.me.queryOptions());
  const storageKey = `${scope.actor.userId}.${scope.workspace.userId}.${id}`;

  const [unsent] = useState(() => unsentWork.get(storageKey));
  const isUnsentNewer = unsent?.savedText === draft.text;
  const [otherText, setOtherText] = useState(
    unsent && !isUnsentNewer && unsent.text !== draft.text ? unsent.text : null,
  );
  const [attached, setAttached] = useState(draft.files);
  const uploads = useFileUploads();
  const { control, formState, handleSubmit, setError, clearErrors, setValue } = useForm<WorkFormType>({
    resolver: zodResolver(workFormSchema, { error: toIssueText }),
    mode: "onChange",
    defaultValues: { text: unsent && isUnsentNewer ? unsent.text : draft.text },
  });
  const [filesError, setFilesError] = useState<string>();

  const submit = useMutation(
    orpc.homework.submit.mutationOptions({
      networkMode: "always",
      scope: getWorkScope(id),
      onSuccess: () => {
        unsentWork.remove(storageKey);
        return queryClient.invalidateQueries({ queryKey: orpc.homework.key() });
      },
    }),
  );
  const text = useWatch({ control, name: "text" });
  const files = [...attached, ...uploads.files];
  const draftState = useDraftAutosave({
    homeworkId: id,
    storageKey,
    saved: draft,
    content: { text, files },
    isPaused: submit.isPending || submit.isSuccess,
  });

  const onSubmit = handleSubmit(async (values) => {
    if (files.length < attached.length + uploads.uploads.length) {
      setFilesError(t("filesNotUploaded"));
      return;
    }
    if (values.text === "" && files.length === 0) {
      setError("text", { message: toErrorMessage({ code: HomeworkErrorCode.EmptyWork }) });
      return;
    }
    await submit
      .mutateAsync({ id, text: values.text, fileIds: files.map((file) => file.id) })
      .catch((error: unknown) => setError("root", { message: toErrorMessage(error) }));
  });

  return (
    <Card gap="lg">
      <Card.Title as="h2">{t("title")}</Card.Title>
      {otherText !== null && (
        <Banner
          variant="warning"
          title={t("otherText.title")}
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setValue("text", otherText, { shouldValidate: true });
                setOtherText(null);
              }}
            >
              {t("otherText.use")}
            </Button>
          }
          onDismiss={() => {
            unsentWork.remove(storageKey);
            setOtherText(null);
          }}
        >
          <span className="line-clamp-3 break-words">{otherText}</span>
        </Banner>
      )}
      <form method="post" noValidate onSubmit={onSubmit}>
        <Column gap="lg">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextareaField control={control} name="text" label={t("text")} className="min-h-40" />
          <FilesField
            attached={attached}
            uploads={uploads}
            error={filesError}
            fileIds={attached.map((file) => file.id)}
            onFileIdsChange={(ids) => setAttached((all) => all.filter((file) => ids.includes(file.id)))}
            max={HOMEWORK_FILES_MAX}
            onErrorChange={(message) => {
              setFilesError(message ?? undefined);
              clearErrors("text");
            }}
          />
          {dueAt && dueAt < now && (
            <Typography variant="text-sm" color="muted">
              {t("overdue")}
            </Typography>
          )}
          <Row gap="md">
            <SubmitButton loading={formState.isSubmitting} disabled={uploads.isUploading}>
              {t("submit")}
            </SubmitButton>
            <DraftState state={draftState} />
          </Row>
        </Column>
      </form>
    </Card>
  );
}
