"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import {
  HOMEWORK_FILES_MAX,
  ReviewVerdict,
  type ReviewVerdictType,
  type SaveReviewInputType,
  saveReviewInputSchema,
  type WorkReviewDtoType,
} from "@workspace/contract/homework/homework.schema";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { TextareaField } from "@workspace/design-system/components/forms/textarea-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { toast } from "@workspace/design-system/components/ui/toast";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { FilesField } from "@/shared/file/files-field";
import { useFileUploads } from "@/shared/file/use-file-uploads";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

const reviewFormSchema = saveReviewInputSchema.pick({ comment: true, grade: true });
type ReviewFormType = z.infer<typeof reviewFormSchema>;

type ReviewFormProps = {
  target: Pick<SaveReviewInputType, "id" | "workId" | "versionId">;
  review: WorkReviewDtoType;
};

export function ReviewForm({ target, review }: ReviewFormProps) {
  const t = useTranslations("homework.review");
  const tWork = useTranslations("homework.work");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const queryClient = useQueryClient();
  const [attached, setAttached] = useState(review.files);
  const [filesError, setFilesError] = useState<string>();
  const uploads = useFileUploads();
  const { control, formState, handleSubmit, setError } = useForm<ReviewFormType>({
    resolver: zodResolver(reviewFormSchema, { error: toIssueText }),
    defaultValues: { comment: review.comment, grade: review.grade },
  });
  const saveReview = useMutation(
    orpc.homework.saveReview.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.homework.key() }),
    }),
  );
  const isBusy = formState.isSubmitting || uploads.isUploading;

  const save = (verdict: ReviewVerdictType | null) =>
    handleSubmit(async (values) => {
      const files = [...attached, ...uploads.files];
      if (files.length < attached.length + uploads.uploads.length) {
        setFilesError(tWork("filesNotUploaded"));
        return;
      }
      if (verdict === ReviewVerdict.NeedsChanges && values.comment === "") {
        setError(
          "comment",
          { message: toErrorMessage({ code: HomeworkErrorCode.CommentRequired }) },
          { shouldFocus: true },
        );
        return;
      }

      try {
        await saveReview.mutateAsync({ ...target, ...values, fileIds: files.map(({ id }) => id), verdict });
        setAttached(files);
        uploads.clear();
        toast.add({ type: "success", title: t(verdict ? "sent" : "saved") });
      } catch (error) {
        setError("root", { message: toErrorMessage(error) });
      }
    });

  return (
    <Card gap="lg">
      <Card.Title as="h2">{t("formTitle")}</Card.Title>
      <form method="post" noValidate onSubmit={save(null)}>
        <Column gap="lg">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextareaField control={control} name="comment" label={t("comment")} className="min-h-32" />
          <TextField
            control={control}
            name="grade"
            label={t("grade")}
            description={t("gradeHint")}
            autoComplete="off"
          />
          <FilesField
            attached={attached}
            uploads={uploads}
            error={filesError}
            fileIds={attached.map(({ id }) => id)}
            onFileIdsChange={(ids) => setAttached((all) => all.filter(({ id }) => ids.includes(id)))}
            max={HOMEWORK_FILES_MAX}
            onErrorChange={(message) => setFilesError(message ?? undefined)}
          />
          <Column gap="sm">
            <Row gap="sm">
              <Button disabled={isBusy} onClick={save(ReviewVerdict.Accepted)}>
                {t("accept")}
              </Button>
              <Button variant="outline" disabled={isBusy} onClick={save(ReviewVerdict.NeedsChanges)}>
                {t("return")}
              </Button>
              <Button type="submit" variant="ghost" disabled={isBusy}>
                {t("saveForLater")}
              </Button>
            </Row>
            <Typography variant="text-sm" color="muted">
              {t("finishHint")}
            </Typography>
          </Column>
        </Column>
      </form>
    </Card>
  );
}
