"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { withReturnPath } from "@workspace/contract/auth/auth.return-path";
import { PasswordField } from "@workspace/design-system/components/forms/password-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthLink } from "@/module/auth/components/auth-link";
import { FormHeader } from "@/module/auth/components/form-header";
import { type ResetPasswordFormType, resetPasswordSchema } from "@/module/auth/schema/reset-password.schema";
import { authClient } from "@/shared/auth/auth.client";
import { useReturnPath } from "@/shared/auth/use-return-path";
import { useSessionChange } from "@/shared/auth/use-session-change";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { routes } from "@/shared/routes.const";

export function ResetPasswordForm() {
  const t = useTranslations("auth");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const changeSession = useSessionChange();
  const returnPath = useReturnPath();
  const token = useSearchParams().get("token");
  const [isLinkUsed, setIsLinkUsed] = useState(false);
  const { control, handleSubmit, setError, formState } = useForm<ResetPasswordFormType>({
    resolver: zodResolver(resetPasswordSchema, { error: toIssueText }),
    defaultValues: { newPassword: "" },
  });

  if (!token || isLinkUsed) {
    return (
      <>
        <FormHeader
          title={t("resetPassword.invalidLink.title")}
          description={t("resetPassword.invalidLink.description")}
        />
        <AuthLink href={withReturnPath(routes.forgotPassword, returnPath)}>
          {t("resetPassword.invalidLink.action")}
        </AuthLink>
      </>
    );
  }

  async function resetPassword({ newPassword }: ResetPasswordFormType) {
    const { error } = await authClient.resetPassword({ newPassword, token: token ?? undefined });

    if (error?.code === "INVALID_TOKEN") {
      setIsLinkUsed(true);
      return;
    }
    if (error) {
      setError("root", { message: toErrorMessage(error) });
      return;
    }

    changeSession(withReturnPath(`${routes.signIn}?reset=1`, returnPath));
  }

  return (
    <>
      <FormHeader title={t("resetPassword.title")} description={t("resetPassword.description")} />
      <form method="post" noValidate onSubmit={handleSubmit(resetPassword)}>
        <Column gap="md">
          <FormError>{formState.errors.root?.message}</FormError>
          <PasswordField
            control={control}
            name="newPassword"
            label={t("fields.newPassword")}
            autoComplete="new-password"
          />
          <SubmitButton loading={formState.isSubmitting} className="w-full">
            {t("resetPassword.submit")}
          </SubmitButton>
        </Column>
      </form>
    </>
  );
}
