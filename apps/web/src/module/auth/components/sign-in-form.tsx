"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createConfirmedPath, withReturnPath } from "@workspace/contract/auth/auth.return-path";
import { PasswordField } from "@workspace/design-system/components/forms/password-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthLink } from "@/module/auth/components/auth-link";
import { CheckEmail } from "@/module/auth/components/check-email";
import { FormHeader } from "@/module/auth/components/form-header";
import { GoogleFailure } from "@/module/auth/components/google-failure";
import { GoogleSignIn } from "@/module/auth/components/google-sign-in";
import { SignInNotice } from "@/module/auth/components/sign-in-notice";
import { type SignInFormType, signInSchema } from "@/module/auth/schema/sign-in.schema";
import { authClient } from "@/shared/auth/auth.client";
import { useReturnPath } from "@/shared/auth/use-return-path";
import { useSessionChange } from "@/shared/auth/use-session-change";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { routes } from "@/shared/routes.const";

export function SignInForm() {
  const t = useTranslations("auth");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const changeSession = useSessionChange();
  const returnPath = useReturnPath();
  const sendConfirmLink = (email: string) =>
    authClient.sendVerificationEmail({ email, callbackURL: createConfirmedPath(returnPath) });
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string>();
  const { control, handleSubmit, setError, formState } = useForm<SignInFormType>({
    resolver: zodResolver(signInSchema, { error: toIssueText }),
    defaultValues: { email: "", password: "" },
  });

  async function askToConfirm(email: string) {
    const { error } = await sendConfirmLink(email);

    if (error) {
      setError("root", { message: toErrorMessage(error) });
      return;
    }

    setUnconfirmedEmail(email);
  }

  async function signIn(values: SignInFormType) {
    const { error } = await authClient.signIn.email(values);

    if (error?.code === "EMAIL_NOT_VERIFIED") {
      await askToConfirm(values.email);
      return;
    }

    if (error) {
      setError("root", { message: toErrorMessage(error) });
      return;
    }

    changeSession(returnPath ?? routes.home);
  }

  if (unconfirmedEmail) {
    return (
      <CheckEmail
        description={t("checkEmail.confirm", { email: unconfirmedEmail })}
        onSendAgain={() => sendConfirmLink(unconfirmedEmail)}
        onChangeEmail={() => setUnconfirmedEmail(undefined)}
      />
    );
  }

  return (
    <>
      <FormHeader title={t("signIn.title")} description={t("signIn.description")} />
      {/* `post` keeps the password out of the URL if the form is submitted before hydration. */}
      <form method="post" noValidate onSubmit={handleSubmit(signIn)}>
        <Column gap="md">
          <SignInNotice />
          <GoogleFailure />
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="email" label={t("fields.email")} type="email" autoComplete="email" />
          <PasswordField
            control={control}
            name="password"
            label={t("fields.password")}
            autoComplete="current-password"
          />
          <AuthLink href={withReturnPath(routes.forgotPassword, returnPath)}>{t("signIn.forgotPasswordLink")}</AuthLink>
          <SubmitButton loading={formState.isSubmitting} className="w-full">
            {t("signIn.submit")}
          </SubmitButton>
          <GoogleSignIn returnPath={returnPath} />
          <Typography variant="text-sm" color="muted">
            {t("signIn.noAccount")}{" "}
            <AuthLink href={withReturnPath(routes.signUp, returnPath)}>{t("signIn.signUpLink")}</AuthLink>
          </Typography>
        </Column>
      </form>
    </>
  );
}
