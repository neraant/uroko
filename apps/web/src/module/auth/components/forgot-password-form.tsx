"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { withReturnPath } from "@workspace/contract/auth/auth.return-path";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthLink } from "@/module/auth/components/auth-link";
import { CheckEmail } from "@/module/auth/components/check-email";
import { FormHeader } from "@/module/auth/components/form-header";
import { type ForgotPasswordFormType, forgotPasswordSchema } from "@/module/auth/schema/forgot-password.schema";
import { authClient } from "@/shared/auth/auth.client";
import { useReturnPath } from "@/shared/auth/use-return-path";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { getSignInPath, routes } from "@/shared/routes.const";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const returnPath = useReturnPath();
  const sendResetLink = (email: string) =>
    authClient.requestPasswordReset({ email, redirectTo: withReturnPath(routes.resetPassword, returnPath) });
  const [sentTo, setSentTo] = useState<string>();
  const { control, handleSubmit, setError, formState } = useForm<ForgotPasswordFormType>({
    resolver: zodResolver(forgotPasswordSchema, { error: toIssueText }),
    defaultValues: { email: "" },
  });

  async function askForLink({ email }: ForgotPasswordFormType) {
    const { error } = await sendResetLink(email);

    if (error) {
      setError("root", { message: toErrorMessage(error) });
      return;
    }

    setSentTo(email);
  }

  if (sentTo) {
    return (
      <CheckEmail
        description={t("checkEmail.reset", { email: sentTo })}
        onSendAgain={() => sendResetLink(sentTo)}
        onChangeEmail={() => setSentTo(undefined)}
      />
    );
  }

  return (
    <>
      <FormHeader title={t("forgotPassword.title")} description={t("forgotPassword.description")} />
      <form method="post" noValidate onSubmit={handleSubmit(askForLink)}>
        <Column gap="md">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="email" label={t("fields.email")} type="email" autoComplete="email" />
          <SubmitButton loading={formState.isSubmitting} className="w-full">
            {t("forgotPassword.submit")}
          </SubmitButton>
          <AuthLink href={getSignInPath(returnPath)}>{t("forgotPassword.signInLink")}</AuthLink>
        </Column>
      </form>
    </>
  );
}
