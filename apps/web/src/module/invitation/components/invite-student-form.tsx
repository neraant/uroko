"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import {
  InvitationState,
  inviteEmailSchema,
  type StudentAccessDtoType,
} from "@workspace/contract/invitation/invitation.schema";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { useAccessMutation } from "@/module/invitation/hooks/use-access-mutation";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { orpc } from "@/shared/orpc/orpc.client";

type InviteStudentFormProps = {
  studentId: string;
  access: Exclude<StudentAccessDtoType, { state: typeof InvitationState.Connected }>;
};

export function InviteStudentForm({ studentId: id, access }: InviteStudentFormProps) {
  const t = useTranslations("invitation.access");
  const locale = useLocale();
  const toIssueText = useIssueText();
  const isInvited = access.state === InvitationState.Invited;
  const invitedEmail = isInvited ? access.email : null;
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(inviteEmailSchema, { error: toIssueText }),
    defaultValues: { email: invitedEmail ?? access.cardEmail ?? "" },
  });
  const { mutate, isPending } = useMutation(orpc.invitation.create.mutationOptions(useAccessMutation(id)));

  return (
    <form method="post" noValidate onSubmit={handleSubmit(({ email }) => mutate({ id, email, locale }))}>
      <Column gap="md">
        <TextField
          control={control}
          name="email"
          type="email"
          label={t("email")}
          description={isInvited ? t("sendAgainHint") : undefined}
          autoComplete="off"
        />
        <Row gap="sm">
          <SubmitButton loading={isPending} variant={isInvited ? "outline" : "default"}>
            {isInvited ? t("sendAgain") : t("send")}
          </SubmitButton>
          {!isInvited && (
            <Button variant="outline" disabled={isPending} onClick={() => mutate({ id, email: null, locale })}>
              {t("createLink")}
            </Button>
          )}
        </Row>
      </Column>
    </form>
  );
}
